import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-rules-evaluation.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from './business-partner-portal-purchase-invoice-identification.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome } from './business-partner-portal-purchase-invoice-identification.types.js';

describe('BusinessPartnerPortalPurchaseInvoiceIdentificationService', () => {
  const INVOICE_ID = 'invoice-1';
  const account = { id: 'account-1', roles: [] };

  const resolveService = { main: vi.fn() };
  const rulesEvaluationService = { identifySupplier: vi.fn() };
  let sequence: string[];
  let service: BusinessPartnerPortalPurchaseInvoiceIdentificationService;

  const outcome = (
    supplier: BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome['supplier'] = {
      status: 'NOT_FOUND',
      tinMismatch: null,
    },
  ): BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome => ({
    invoiceId: INVOICE_ID,
    legalEntityId: 'LE_A',
    supplier,
    legalEntity: { status: 'KEPT', readTin: null },
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    sequence = [];
    resolveService.main.mockImplementation(async () => {
      sequence.push('resolve');
      return outcome();
    });
    rulesEvaluationService.identifySupplier.mockImplementation(async () => {
      sequence.push('identification-table');
      return { result: {}, isSupplierAssociated: false };
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceIdentificationService,
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
          useValue: resolveService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
          useValue: rulesEvaluationService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceIdentificationService);
  });

  it('resolves and then evaluates the identification table, passing the origin', async () => {
    await service.main(INVOICE_ID, 'RE_IDENTIFICATION');

    expect(sequence).toEqual(['resolve', 'identification-table']);
    expect(resolveService.main).toHaveBeenCalledWith({
      invoiceId: INVOICE_ID,
      origin: 'RE_IDENTIFICATION',
    });
  });

  it('returns the resolve outcome as it is when no rule associated a supplier', async () => {
    expect(await service.main(INVOICE_ID, 'IDENTIFICATION')).toEqual(outcome());
  });

  it('turns the supplier into ASSIGNED_BY_RULE, with no mismatch, when a rule associated one', async () => {
    resolveService.main.mockResolvedValue(
      outcome({ status: 'TIN_MISMATCH', tinMismatch: { readTin: 'Z', supplierTin: 'B' } }),
    );
    rulesEvaluationService.identifySupplier.mockResolvedValue({
      result: {},
      isSupplierAssociated: true,
    });

    const result = await service.main(INVOICE_ID, 'RE_IDENTIFICATION');

    expect(result.supplier).toEqual({ status: 'ASSIGNED_BY_RULE', tinMismatch: null });
  });

  it('evaluates the table with the account of the caller in the handler meta', async () => {
    await service.main(INVOICE_ID, 'RE_IDENTIFICATION', account as never);

    expect(rulesEvaluationService.identifySupplier).toHaveBeenCalledWith({
      invoiceId: INVOICE_ID,
      handlerMeta: { currentAccount: account },
    });
  });

  it('evaluates the table without handler meta when the system runs it', async () => {
    await service.main(INVOICE_ID, 'IDENTIFICATION');

    expect(rulesEvaluationService.identifySupplier).toHaveBeenCalledWith({
      invoiceId: INVOICE_ID,
    });
  });

  it('depends on neither the trace reader nor the state mover: it reads no trace and moves nothing', () => {
    const names = (
      Reflect.getMetadata(
        'design:paramtypes',
        BusinessPartnerPortalPurchaseInvoiceIdentificationService,
      ) as Array<{ name: string }>
    ).map((dependency) => dependency.name);

    expect(names).toEqual([
      'BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService',
      'BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService',
    ]);
  });
});
