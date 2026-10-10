import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/invoice-ocr/business-partner-portal-invoice-ocr.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { AUTOMATION_STATE_MACHINE_READER } from '@bridges/automation/state-machine/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from './business-partner-portal-purchase-invoice-identification-verdict.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome } from './business-partner-portal-purchase-invoice-identification.types.js';

describe('BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService', () => {
  const INVOICE_ID = 'invoice-1';
  const tx = { marker: 'VERDICT_TX' };
  const invoice = {
    id: INVOICE_ID,
    stateId: 'state-extracted',
    invoiceNumber: 'PINV-2026-0001',
    supplierLegalName: 'Acme SL',
    supplierTin: 'B83910570',
    invoiceDate: '2026-09-01',
    totalAmount: 100,
    currencyCode: 'EUR',
  };
  const noticeInvoice = {
    invoiceNumber: 'PINV-2026-0001',
    supplierLegalName: 'Acme SL',
    supplierTin: 'B83910570',
    invoiceDate: '2026-09-01',
    totalAmount: 100,
    currencyCode: 'EUR',
  };

  const findInvoiceService = { main: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const stateReader = { findStateByCode: vi.fn() };
  const noticeService = { notify: vi.fn() };
  const db = { transaction: vi.fn() };

  let sequence: string[];
  let committedTraces: any[];
  let service: BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService;

  const outcome = (
    overrides: {
      supplier?: Partial<BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome['supplier']>;
      legalEntity?: Partial<
        BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome['legalEntity']
      >;
      legalEntityId?: string | null;
    } = {},
  ): BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome => ({
    invoiceId: INVOICE_ID,
    legalEntityId: overrides.legalEntityId === undefined ? 'LE_A' : overrides.legalEntityId,
    supplier: { status: 'ASSIGNED_BY_TIN', tinMismatch: null, ...overrides.supplier },
    legalEntity: { status: 'KEPT', readTin: null, ...overrides.legalEntity },
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    committedTraces = [];
    findInvoiceService.main.mockResolvedValue(invoice);
    stateReader.findStateByCode.mockResolvedValue({ id: 'state-extracted', code: 'EXTRACTED' });
    stateMover.moveTo.mockImplementation(async (_id: string, code: string) => {
      sequence.push(`move:${code}`);
    });
    noticeService.notify.mockImplementation(async ({ noticeType }: { noticeType: string }) => {
      sequence.push(`notice:${noticeType}`);
    });
    db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<unknown>) => {
      const pending: any[] = [];
      createTraceService.main.mockImplementation(async (payload: any, meta: any) => {
        sequence.push(`trace:${payload.eventType}`);
        pending.push({ ...payload, tx: meta?.repositoryOptions?.transaction });
      });
      const result = await callback(tx);
      committedTraces.push(...pending);
      return result;
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: noticeService },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: stateReader },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService);
  });

  it('has no OCR provider among its dependencies: re-running never repeats the OCR', () => {
    const dependencies: unknown[] = Reflect.getMetadata(
      'design:paramtypes',
      BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
    );

    expect(dependencies.length).toBeGreaterThan(0);
    expect(dependencies).not.toContain(BusinessPartnerPortalInvoiceOcrService);
  });

  describe('an invoice a rules-engine action already moved out of EXTRACTED', () => {
    beforeEach(() => {
      findInvoiceService.main.mockResolvedValue({ ...invoice, stateId: 'state-held' });
    });

    it('is not blocked and no BLOCKED_WITHOUT_SUPPLIER notice goes out, even without supplier', async () => {
      await service.main(outcome({ supplier: { status: 'NOT_FOUND' } }));

      expect(stateMover.moveTo).not.toHaveBeenCalled();
      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it('is not sent to review for several suppliers or a customer CIF without legal entity', async () => {
      await service.main(
        outcome({
          supplier: { status: 'SEVERAL' },
          legalEntity: { status: 'WITHOUT_LEGAL_ENTITY', readTin: 'Q00000000' },
        }),
      );

      expect(stateMover.moveTo).not.toHaveBeenCalled();
    });

    it('still records the customer CIF trace: it describes what was read, not the state', async () => {
      await service.main(
        outcome({ legalEntity: { status: 'WITHOUT_LEGAL_ENTITY', readTin: 'Q00000000' } }),
      );

      expect(committedTraces.map((trace) => trace.eventType)).toEqual([
        'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
      ]);
    });
  });

  it('does not block nor send to review a supplier assigned by a rule', async () => {
    await service.main(outcome({ supplier: { status: 'ASSIGNED_BY_RULE', tinMismatch: null } }));

    expect(stateMover.moveTo).not.toHaveBeenCalled();
    expect(noticeService.notify).not.toHaveBeenCalled();
    expect(committedTraces).toEqual([]);
  });

  it('blocks an invoice without supplier and notifies its legal entity after the move resolves', async () => {
    await service.main(outcome({ supplier: { status: 'NOT_FOUND' } }));

    expect(sequence).toEqual(['move:BLOCKED_WITHOUT_SUPPLIER', 'notice:BLOCKED_WITHOUT_SUPPLIER']);
    expect(stateMover.moveTo).toHaveBeenCalledWith(INVOICE_ID, 'BLOCKED_WITHOUT_SUPPLIER');
    expect(noticeService.notify).toHaveBeenCalledWith({
      legalEntityId: 'LE_A',
      noticeType: 'BLOCKED_WITHOUT_SUPPLIER',
      invoice: noticeInvoice,
    });
  });

  it('lets a missing supplier win over a customer CIF without legal entity, and still traces the CIF read', async () => {
    await service.main(
      outcome({
        supplier: { status: 'NOT_FOUND' },
        legalEntity: { status: 'WITHOUT_LEGAL_ENTITY', readTin: 'Q00000000' },
      }),
    );

    expect(sequence).toEqual([
      'trace:CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
      'move:BLOCKED_WITHOUT_SUPPLIER',
      'notice:BLOCKED_WITHOUT_SUPPLIER',
    ]);
    expect(stateMover.moveTo).toHaveBeenCalledTimes(1);
    expect(noticeService.notify).toHaveBeenCalledWith(
      expect.objectContaining({ legalEntityId: 'LE_A' }),
    );
  });

  it('sends several suppliers to review without a notice of its own (state entry sends it)', async () => {
    await service.main(outcome({ supplier: { status: 'SEVERAL' } }));

    expect(stateMover.moveTo).toHaveBeenCalledWith(INVOICE_ID, 'IN_REVIEW');
    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  it('sends a customer CIF without legal entity to review and traces the CIF read, inside a transaction', async () => {
    await service.main(
      outcome({ legalEntity: { status: 'WITHOUT_LEGAL_ENTITY', readTin: 'Q00000000' } }),
    );

    expect(sequence).toEqual(['trace:CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY', 'move:IN_REVIEW']);
    expect(committedTraces).toEqual([
      {
        id: expect.any(String),
        purchaseInvoiceHeaderId: INVOICE_ID,
        eventType: 'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
        accountId: null,
        detail: { readTin: 'Q00000000' },
        tx,
      },
    ]);
  });

  it('leaves a fully identified invoice alone: no move, no notice, no trace', async () => {
    await service.main(outcome());

    expect(stateMover.moveTo).not.toHaveBeenCalled();
    expect(noticeService.notify).not.toHaveBeenCalled();
    expect(createTraceService.main).not.toHaveBeenCalled();
  });

  it('traces and notifies a PORTAL CIF divergence without moving the invoice', async () => {
    await service.main(
      outcome({
        supplier: {
          status: 'ASSIGNED_BY_CHANNEL',
          tinMismatch: { readTin: 'Z99999999', supplierTin: 'B83910570' },
        },
      }),
    );

    expect(committedTraces).toEqual([
      expect.objectContaining({
        eventType: 'SUPPLIER_TIN_MISMATCH',
        purchaseInvoiceHeaderId: INVOICE_ID,
        detail: { readTin: 'Z99999999', supplierTin: 'B83910570' },
      }),
    ]);
    expect(noticeService.notify).toHaveBeenCalledWith({
      legalEntityId: 'LE_A',
      noticeType: 'SUPPLIER_TIN_MISMATCH',
      invoice: noticeInvoice,
    });
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  it('sends no notice of any kind when the invoice has no legal entity, but still moves and traces', async () => {
    await service.main(
      outcome({
        legalEntityId: null,
        supplier: {
          status: 'NOT_FOUND',
          tinMismatch: { readTin: 'Z99999999', supplierTin: 'B83910570' },
        },
        legalEntity: { status: 'WITHOUT_LEGAL_ENTITY', readTin: null },
      }),
    );

    expect(stateMover.moveTo).toHaveBeenCalledWith(INVOICE_ID, 'BLOCKED_WITHOUT_SUPPLIER');
    expect(committedTraces.map((trace) => trace.eventType)).toEqual([
      'CUSTOMER_TIN_WITHOUT_LEGAL_ENTITY',
      'SUPPLIER_TIN_MISMATCH',
    ]);
    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  it('keeps the trace lines and sends no notice when the move fails', async () => {
    stateMover.moveTo.mockRejectedValue(new Error('state not configured'));

    await expect(
      service.main(
        outcome({
          supplier: { status: 'NOT_FOUND' },
          legalEntity: { status: 'WITHOUT_LEGAL_ENTITY', readTin: 'Q00000000' },
        }),
      ),
    ).rejects.toThrow('state not configured');

    expect(committedTraces).toHaveLength(1);
    expect(noticeService.notify).not.toHaveBeenCalled();
  });
});
