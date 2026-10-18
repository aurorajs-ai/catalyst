import { BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService } from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from './business-partner-portal-purchase-invoice-duplicate.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from './business-partner-portal-purchase-invoice-identification-verdict.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from './business-partner-portal-purchase-invoice-identification.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceIdentificationService', () => {
  const resolveService = { main: vi.fn() };
  // The two rules tables, one entry method each: identification first, business second.
  const rulesEvaluationService = { identifySupplier: vi.fn(), main: vi.fn() };
  const verdictService = { main: vi.fn() };
  const duplicateService = { main: vi.fn() };
  const taxValidationService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceIdentificationService;

  const identified = (isSupplierAssociated: boolean) => ({
    result: { rules: [] },
    isSupplierAssociated,
  });
  const business = (isDeleted: boolean) => ({ result: { rules: [] }, isDeleted });

  beforeEach(async () => {
    vi.clearAllMocks();
    rulesEvaluationService.identifySupplier.mockResolvedValue(identified(false));
    rulesEvaluationService.main.mockResolvedValue(business(false));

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
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
          useValue: verdictService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceDuplicateService,
          useValue: duplicateService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
          useValue: taxValidationService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceIdentificationService);
  });

  it('runs resolve, then the identification rules, then the business rules, then hands the outcome to the verdict unchanged, then checks duplicates, then validates the taxes', async () => {
    const sequence: string[] = [];
    const outcome = { invoiceId: 'invoice-1', marker: 'the object resolve returned' };
    resolveService.main.mockImplementation(async () => {
      sequence.push('resolve');
      return outcome;
    });
    rulesEvaluationService.identifySupplier.mockImplementation(async () => {
      sequence.push('identification rules');
      return identified(false);
    });
    rulesEvaluationService.main.mockImplementation(async () => {
      sequence.push('business rules');
      return business(false);
    });
    verdictService.main.mockImplementation(async () => {
      sequence.push('verdict');
    });
    duplicateService.main.mockImplementation(async () => {
      sequence.push('duplicate');
    });
    taxValidationService.main.mockImplementation(async () => {
      sequence.push('taxes');
    });

    await service.main('invoice-1', 'RE_IDENTIFICATION');

    expect(resolveService.main).toHaveBeenCalledWith({
      invoiceId: 'invoice-1',
      origin: 'RE_IDENTIFICATION',
    });
    expect(rulesEvaluationService.identifySupplier).toHaveBeenCalledWith({
      invoiceId: 'invoice-1',
    });
    expect(rulesEvaluationService.main).toHaveBeenCalledWith({ invoiceId: 'invoice-1' });
    expect(verdictService.main.mock.calls[0][0]).toBe(outcome);
    expect(duplicateService.main).toHaveBeenCalledWith('invoice-1');
    expect(taxValidationService.main).toHaveBeenCalledWith('invoice-1');
    expect(sequence).toEqual([
      'resolve',
      'identification rules',
      'business rules',
      'verdict',
      'duplicate',
      'taxes',
    ]);
  });

  describe('rules-engine evaluation between resolve and verdict', () => {
    const outcomeOf = (supplier: Record<string, unknown>) => ({
      invoiceId: 'invoice-1',
      legalEntityId: 'legal-entity-1',
      supplier,
      legalEntity: { status: 'KEPT', readTin: null },
    });

    it('after a succeeded ASSOCIATE_TO_SUPPLIER the verdict gets the supplier as assigned by a rule and no TIN mismatch, the rest of the outcome untouched', async () => {
      resolveService.main.mockResolvedValue(
        outcomeOf({
          status: 'NOT_FOUND',
          tinMismatch: { readTin: 'FR123', supplierTin: 'ES123' },
        }),
      );
      rulesEvaluationService.identifySupplier.mockResolvedValue(identified(true));

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(verdictService.main).toHaveBeenCalledWith(
        outcomeOf({ status: 'ASSIGNED_BY_RULE', tinMismatch: null }),
      );
    });

    it('hands the resolve outcome to the verdict unchanged when no identification rule associated a supplier', async () => {
      const outcome = outcomeOf({
        status: 'NOT_FOUND',
        tinMismatch: { readTin: 'FR123', supplierTin: 'ES123' },
      });
      resolveService.main.mockResolvedValue(outcome);

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(verdictService.main.mock.calls[0][0]).toBe(outcome);
    });

    it('stops the pipeline when a business DELETE succeeded: no verdict, no duplicate check, no tax validation', async () => {
      resolveService.main.mockResolvedValue(outcomeOf({ status: 'KEPT', tinMismatch: null }));
      rulesEvaluationService.main.mockResolvedValue(business(true));

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(verdictService.main).not.toHaveBeenCalled();
      expect(duplicateService.main).not.toHaveBeenCalled();
      expect(taxValidationService.main).not.toHaveBeenCalled();
    });

    it('forwards the account of a user-triggered run to BOTH evaluations and nothing else of the caller context', async () => {
      resolveService.main.mockResolvedValue({ invoiceId: 'invoice-1' });
      const account = { id: 'account-1', roles: [] };

      await service.main('invoice-1', 'RE_IDENTIFICATION', account as any);

      // Only `currentAccount`: no repository options, so no transaction can leak into the pipeline.
      expect(rulesEvaluationService.identifySupplier.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
        handlerMeta: { currentAccount: account },
      });
      expect(rulesEvaluationService.main.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
        handlerMeta: { currentAccount: account },
      });
    });

    it('evaluates both tables without an account for a system run', async () => {
      resolveService.main.mockResolvedValue({ invoiceId: 'invoice-1' });

      await service.main('invoice-1', 'IDENTIFICATION');

      expect(rulesEvaluationService.identifySupplier.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
      });
      expect(rulesEvaluationService.main.mock.calls[0][0]).toStrictEqual({
        invoiceId: 'invoice-1',
      });
    });

    it('tells its caller whether a rule deleted the invoice', async () => {
      resolveService.main.mockResolvedValue(outcomeOf({ status: 'KEPT', tinMismatch: null }));

      expect(await service.main('invoice-1', 'IDENTIFICATION')).toEqual({ isDeleted: false });

      rulesEvaluationService.main.mockResolvedValue(business(true));
      expect(await service.main('invoice-1', 'IDENTIFICATION')).toEqual({ isDeleted: true });
    });

    it('does not run the business rules nor the verdict when the identification evaluation fails', async () => {
      resolveService.main.mockResolvedValue({ invoiceId: 'invoice-1' });
      rulesEvaluationService.identifySupplier.mockRejectedValue(new Error('identification failed'));

      await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow(
        'identification failed',
      );

      expect(rulesEvaluationService.main).not.toHaveBeenCalled();
      expect(verdictService.main).not.toHaveBeenCalled();
    });

    it('does not run the verdict when the business evaluation fails', async () => {
      resolveService.main.mockResolvedValue({ invoiceId: 'invoice-1' });
      rulesEvaluationService.main.mockRejectedValue(new Error('rules failed'));

      await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('rules failed');

      expect(verdictService.main).not.toHaveBeenCalled();
    });
  });

  it('does not run the verdict when resolve fails', async () => {
    resolveService.main.mockRejectedValue(new Error('resolve failed'));

    await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('resolve failed');

    expect(rulesEvaluationService.identifySupplier).not.toHaveBeenCalled();
    expect(verdictService.main).not.toHaveBeenCalled();
    expect(duplicateService.main).not.toHaveBeenCalled();
    expect(taxValidationService.main).not.toHaveBeenCalled();
  });

  it('does not check duplicates when the verdict fails', async () => {
    resolveService.main.mockResolvedValue({ invoiceId: 'invoice-1' });
    verdictService.main.mockRejectedValue(new Error('verdict failed'));

    await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('verdict failed');

    expect(duplicateService.main).not.toHaveBeenCalled();
    expect(taxValidationService.main).not.toHaveBeenCalled();
  });

  it('does not validate the taxes when the duplicate check fails', async () => {
    resolveService.main.mockResolvedValue({ invoiceId: 'invoice-1' });
    verdictService.main.mockResolvedValue(undefined);
    duplicateService.main.mockRejectedValue(new Error('duplicate failed'));

    await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('duplicate failed');

    expect(taxValidationService.main).not.toHaveBeenCalled();
  });

  it('depends only on resolve, the rules evaluation, verdict, the duplicate check and the tax validation: no OCR provider, so re-running never repeats the OCR', () => {
    const dependencies = Reflect.getMetadata(
      'design:paramtypes',
      BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    );

    expect(dependencies).toEqual([
      BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
      BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService,
      BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
      BusinessPartnerPortalPurchaseInvoiceDuplicateService,
      BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
    ]);
  });
});
