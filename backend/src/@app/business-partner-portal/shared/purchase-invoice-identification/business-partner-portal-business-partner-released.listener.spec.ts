import { BusinessPartnerPortalGetPurchaseInvoiceHeadersService } from '@app/business-partner-portal/purchase-invoice-header/application/get/business-partner-portal-get-purchase-invoice-headers.service.js';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService } from '../purchase-invoice-extraction/business-partner-portal-purchase-invoice-extraction-routing.service.js';
import { BusinessPartnerPortalBusinessPartnerReleasedListener } from './business-partner-portal-business-partner-released.listener.js';

// `@nestjs/event-emitter` keeps the registered events on the method as this metadata.
const EVENT_LISTENER_METADATA = 'EVENT_LISTENER_METADATA';

describe('BusinessPartnerPortalBusinessPartnerReleasedListener', () => {
  const IN_REVIEW_STATE_ID = 'state-in-review';
  const WAITING_ISSUES = ['WITHOUT_SUPPLIER', 'SUPPLIER_TIN_MISMATCH'];
  const getInvoicesService = { main: vi.fn() };
  const routingService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  let listener: BusinessPartnerPortalBusinessPartnerReleasedListener;

  const waiting = (id: string, supplierTin: string | null) => ({ id, supplierTin });
  const event = (partner: { id: string; tin: string | null; type: string[] }) => ({
    payload: partner,
  });
  const routedIds = () => routingService.main.mock.calls.map(([call]) => call.invoiceId);

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    stateReader.findStateByCode.mockResolvedValue({ id: IN_REVIEW_STATE_ID });
    routingService.main.mockResolvedValue({ invoice: {}, state: {} });
    getInvoicesService.main.mockResolvedValue([
      waiting('i-prefixed', 'ES-B83910570'),
      waiting('i-bare', 'B83910570'),
      waiting('i-other', 'A11111111'),
      waiting('i-no-tin', null),
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalBusinessPartnerReleasedListener,
        {
          provide: BusinessPartnerPortalGetPurchaseInvoiceHeadersService,
          useValue: getInvoicesService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceExtractionRoutingService,
          useValue: routingService,
        },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
      ],
    }).compile();

    listener = moduleRef.get(BusinessPartnerPortalBusinessPartnerReleasedListener);
  });

  it('listens to both the created and the updated event of a business partner', () => {
    const registered = Reflect.getMetadata(
      EVENT_LISTENER_METADATA,
      BusinessPartnerPortalBusinessPartnerReleasedListener.prototype.main,
    );

    expect(registered.map((entry: { event: string }) => entry.event).sort()).toEqual([
      'businessPartnerPortal.businessPartner.created',
      'businessPartnerPortal.businessPartner.updated',
    ]);
  });

  it('asks for the IN_REVIEW invoices holding WITHOUT_SUPPLIER or SUPPLIER_TIN_MISMATCH', async () => {
    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] }));

    expect(getInvoicesService.main).toHaveBeenCalledWith({
      where: {
        and: [
          { stateId: { eq: IN_REVIEW_STATE_ID } },
          { or: WAITING_ISSUES.map((issue) => ({ issues: { contains: [issue] } })) },
        ],
      },
    });
  });

  it('routes each invoice whose CIF matches from IN_REVIEW, clearing both supplier issues in the move', async () => {
    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] }));

    expect(routingService.main.mock.calls).toEqual([
      [
        {
          invoiceId: 'i-prefixed',
          fromStateCode: 'IN_REVIEW',
          origin: 'RE_IDENTIFICATION',
          changes: { issueChanges: { remove: WAITING_ISSUES } },
        },
      ],
      [
        {
          invoiceId: 'i-bare',
          fromStateCode: 'IN_REVIEW',
          origin: 'RE_IDENTIFICATION',
          changes: { issueChanges: { remove: WAITING_ISSUES } },
        },
      ],
    ]);
  });

  it('runs as the system: no account, so the automatic edges are used and no role is checked', async () => {
    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] }));

    for (const [call] of routingService.main.mock.calls) {
      expect(call).not.toHaveProperty('account');
    }
  });

  it('matches with the widened normalization: a partner tin B/83910570 releases an invoice read as ES-B83910570', async () => {
    getInvoicesService.main.mockResolvedValue([
      waiting('i-prefixed', 'ES-B83910570'),
      waiting('i-slash', 'B_839.105 70'),
      waiting('i-other', 'A11111111'),
    ]);

    await listener.main(event({ id: 'p1', tin: 'B/83910570', type: ['SUPPLIER'] }));

    expect(routedIds()).toEqual(['i-prefixed', 'i-slash']);
  });

  it('logs a failing invoice and still routes the next one', async () => {
    routingService.main.mockRejectedValueOnce(new Error('machine rejected the move'));

    await expect(
      listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] })),
    ).resolves.toBeUndefined();

    expect(Logger.prototype.error).toHaveBeenCalledWith(
      expect.stringContaining('i-prefixed'),
      expect.anything(),
    );
    expect(routedIds()).toEqual(['i-prefixed', 'i-bare']);
  });

  it('leaves an invoice in review for another reason untouched, even with the same CIF (the query is what protects it)', async () => {
    // The fake store honors the query like the database does: an invoice in review for another
    // reason is returned only if the listener forgets the issue filter.
    const store = [
      {
        id: 'i-waiting',
        supplierTin: 'B83910570',
        stateId: IN_REVIEW_STATE_ID,
        issues: ['WITHOUT_SUPPLIER'],
      },
      {
        id: 'i-mismatch',
        supplierTin: 'B83910570',
        stateId: IN_REVIEW_STATE_ID,
        issues: ['SUPPLIER_TIN_MISMATCH', 'TAX_ERROR'],
      },
      { id: 'i-tax', supplierTin: 'B83910570', stateId: IN_REVIEW_STATE_ID, issues: ['TAX_ERROR'] },
      { id: 'i-extracted', supplierTin: 'ES-B83910570', stateId: 'state-extracted', issues: [] },
    ];
    getInvoicesService.main.mockImplementation(
      async (query: {
        where: {
          and: [{ stateId: { eq: string } }, { or: { issues: { contains: string[] } }[] }];
        };
      }) =>
        store.filter(
          (invoice) =>
            invoice.stateId === query.where.and[0].stateId.eq &&
            query.where.and[1].or.some(({ issues }) =>
              issues.contains.every((issue) => invoice.issues.includes(issue)),
            ),
        ),
    );

    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] }));

    expect(routedIds()).toEqual(['i-waiting', 'i-mismatch']);
  });

  it('skips an invoice that also holds SEVERAL_SUPPLIERS: saving one of the matching suppliers never resolves that ambiguity', async () => {
    getInvoicesService.main.mockResolvedValue([
      {
        id: 'i-ambiguous',
        supplierTin: 'B83910570',
        issues: ['SUPPLIER_TIN_MISMATCH', 'SEVERAL_SUPPLIERS'],
      },
      { id: 'i-mismatch', supplierTin: 'B83910570', issues: ['SUPPLIER_TIN_MISMATCH'] },
    ]);

    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] }));

    expect(routedIds()).toEqual(['i-mismatch']);
  });

  it('routes nothing for a partner without tin, without reading any invoice', async () => {
    await listener.main(event({ id: 'p1', tin: null, type: ['SUPPLIER'] }));

    expect(getInvoicesService.main).not.toHaveBeenCalled();
    expect(routingService.main).not.toHaveBeenCalled();
  });

  it('routes nothing for a partner whose type lacks SUPPLIER: the invoices are never read', async () => {
    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['CUSTOMER'] }));

    expect(getInvoicesService.main).not.toHaveBeenCalled();
    expect(routingService.main).not.toHaveBeenCalled();
  });

  it('fails visibly when the IN_REVIEW state is not configured', async () => {
    stateReader.findStateByCode.mockResolvedValue(null);

    await expect(
      listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] })),
    ).rejects.toThrow('IN_REVIEW');
  });
});
