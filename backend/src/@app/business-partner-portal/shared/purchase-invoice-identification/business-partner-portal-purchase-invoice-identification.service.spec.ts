import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceTaxValidationService } from '../purchase-invoice-tax-validation/business-partner-portal-purchase-invoice-tax-validation.service.js';
import { BusinessPartnerPortalPurchaseInvoiceDuplicateService } from './business-partner-portal-purchase-invoice-duplicate.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from './business-partner-portal-purchase-invoice-identification-verdict.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from './business-partner-portal-purchase-invoice-identification.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceIdentificationService', () => {
  const resolveService = { main: vi.fn() };
  const verdictService = { main: vi.fn() };
  const duplicateService = { main: vi.fn() };
  const taxValidationService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceIdentificationService;

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceIdentificationService,
        {
          provide: BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
          useValue: resolveService,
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

  it('runs resolve with the invoice and the origin, then hands its outcome to the verdict unchanged, then checks duplicates, then validates the taxes', async () => {
    const sequence: string[] = [];
    const outcome = { invoiceId: 'invoice-1', marker: 'the object resolve returned' };
    resolveService.main.mockImplementation(async () => {
      sequence.push('resolve');
      return outcome;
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
    expect(verdictService.main.mock.calls[0][0]).toBe(outcome);
    expect(duplicateService.main).toHaveBeenCalledWith('invoice-1');
    expect(taxValidationService.main).toHaveBeenCalledWith('invoice-1');
    expect(sequence).toEqual(['resolve', 'verdict', 'duplicate', 'taxes']);
  });

  it('does not run the verdict when resolve fails', async () => {
    resolveService.main.mockRejectedValue(new Error('resolve failed'));

    await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('resolve failed');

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

  it('depends only on resolve, verdict, the duplicate check and the tax validation: no OCR provider, so re-running never repeats the OCR', () => {
    const dependencies = Reflect.getMetadata(
      'design:paramtypes',
      BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    );

    expect(dependencies).toEqual([
      BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
      BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
      BusinessPartnerPortalPurchaseInvoiceDuplicateService,
      BusinessPartnerPortalPurchaseInvoiceTaxValidationService,
    ]);
  });
});
