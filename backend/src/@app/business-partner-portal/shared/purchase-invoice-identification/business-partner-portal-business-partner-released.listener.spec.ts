import { BusinessPartnerPortalGetPurchaseInvoiceHeadersService } from '@app/business-partner-portal/purchase-invoice-header/application/get/business-partner-portal-get-purchase-invoice-headers.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalBusinessPartnerReleasedListener } from './business-partner-portal-business-partner-released.listener.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from './business-partner-portal-purchase-invoice-identification.service.js';

// `@nestjs/event-emitter` keeps the registered events on the method as this metadata.
const EVENT_LISTENER_METADATA = 'EVENT_LISTENER_METADATA';

describe('BusinessPartnerPortalBusinessPartnerReleasedListener', () => {
  const BLOCKED_STATE_ID = 'state-blocked';
  const getInvoicesService = { main: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const identificationService = { main: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  let sequence: string[];
  let listener: BusinessPartnerPortalBusinessPartnerReleasedListener;

  const blocked = (id: string, supplierTin: string | null) => ({ id, supplierTin });
  const event = (partner: { id: string; tin: string | null; type: string[] }) => ({
    payload: partner,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    sequence = [];
    stateReader.findStateByCode.mockResolvedValue({ id: BLOCKED_STATE_ID });
    stateMover.moveTo.mockImplementation(async (invoiceId: string, code: string) => {
      sequence.push(`move:${invoiceId}:${code}`);
    });
    identificationService.main.mockImplementation(async (invoiceId: string, origin: string) => {
      sequence.push(`identify:${invoiceId}:${origin}`);
    });
    getInvoicesService.main.mockResolvedValue([
      blocked('i-prefixed', 'ES-B83910570'),
      blocked('i-bare', 'B83910570'),
      blocked('i-other', 'A11111111'),
      blocked('i-no-tin', null),
    ]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalBusinessPartnerReleasedListener,
        {
          provide: BusinessPartnerPortalGetPurchaseInvoiceHeadersService,
          useValue: getInvoicesService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationService,
          useValue: identificationService,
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

  it('releases only the blocked invoices whose CIF matches, each moved and then identified', async () => {
    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] }));

    expect(getInvoicesService.main).toHaveBeenCalledWith({
      where: { stateId: { eq: BLOCKED_STATE_ID } },
    });
    expect(sequence).toEqual([
      'move:i-prefixed:EXTRACTED',
      'identify:i-prefixed:RE_IDENTIFICATION',
      'move:i-bare:EXTRACTED',
      'identify:i-bare:RE_IDENTIFICATION',
    ]);
  });

  it('matches with the widened normalization: a partner tin B/83910570 releases an invoice read as ES-B83910570', async () => {
    getInvoicesService.main.mockResolvedValue([
      blocked('i-prefixed', 'ES-B83910570'),
      blocked('i-slash', 'B_839.105 70'),
      blocked('i-other', 'A11111111'),
    ]);

    await listener.main(event({ id: 'p1', tin: 'B/83910570', type: ['SUPPLIER'] }));

    expect(sequence).toEqual([
      'move:i-prefixed:EXTRACTED',
      'identify:i-prefixed:RE_IDENTIFICATION',
      'move:i-slash:EXTRACTED',
      'identify:i-slash:RE_IDENTIFICATION',
    ]);
  });

  it('logs a failing invoice and still releases the next one', async () => {
    stateMover.moveTo.mockImplementationOnce(async () => {
      throw new Error('machine rejected the move');
    });

    await expect(
      listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] })),
    ).resolves.toBeUndefined();

    expect(Logger.prototype.error).toHaveBeenCalledWith(
      expect.stringContaining('i-prefixed'),
      expect.anything(),
    );
    expect(sequence).toEqual(['move:i-bare:EXTRACTED', 'identify:i-bare:RE_IDENTIFICATION']);
  });

  it('logs an invoice whose identification fails and goes on with the next', async () => {
    identificationService.main.mockImplementationOnce(async () => {
      throw new Error('identification failed');
    });

    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] }));

    expect(stateMover.moveTo).toHaveBeenCalledTimes(2);
    expect(identificationService.main).toHaveBeenCalledTimes(2);
  });

  it('leaves an invoice that is no longer blocked untouched, even with the same CIF (the state filter is what protects it)', async () => {
    // The fake store honors the `stateId` of the query like the database does: an invoice in
    // review is returned only if the listener forgets to filter by the blocked state.
    const store = [
      { id: 'i-blocked', supplierTin: 'B83910570', stateId: BLOCKED_STATE_ID },
      { id: 'i-in-review', supplierTin: 'B83910570', stateId: 'state-in-review' },
      { id: 'i-extracted', supplierTin: 'ES-B83910570', stateId: 'state-extracted' },
    ];
    getInvoicesService.main.mockImplementation(
      async (query?: { where?: { stateId?: { eq: string } } }) =>
        store.filter(
          (invoice) => !query?.where?.stateId || invoice.stateId === query.where.stateId.eq,
        ),
    );

    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] }));

    expect(sequence).toEqual(['move:i-blocked:EXTRACTED', 'identify:i-blocked:RE_IDENTIFICATION']);
  });

  it('releases nothing for a partner without tin, without reading any invoice', async () => {
    await listener.main(event({ id: 'p1', tin: null, type: ['SUPPLIER'] }));

    expect(getInvoicesService.main).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  it('releases nothing for a partner whose type lacks SUPPLIER: the invoices are never read', async () => {
    await listener.main(event({ id: 'p1', tin: 'B83910570', type: ['CUSTOMER'] }));

    expect(getInvoicesService.main).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  it('fails visibly when the blocked state is not configured', async () => {
    stateReader.findStateByCode.mockResolvedValue(null);

    await expect(
      listener.main(event({ id: 'p1', tin: 'B83910570', type: ['SUPPLIER'] })),
    ).rejects.toThrow('BLOCKED_WITHOUT_SUPPLIER');
  });
});
