import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService } from './business-partner-portal-purchase-invoice-identification-resolve.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService } from './business-partner-portal-purchase-invoice-identification-verdict.service.js';
import { BusinessPartnerPortalPurchaseInvoiceIdentificationService } from './business-partner-portal-purchase-invoice-identification.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceIdentificationService', () => {
  const resolveService = { main: vi.fn() };
  const verdictService = { main: vi.fn() };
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
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceIdentificationService);
  });

  it('runs resolve with the invoice and the origin, then hands its outcome to the verdict unchanged', async () => {
    const sequence: string[] = [];
    const outcome = { invoiceId: 'invoice-1', marker: 'the object resolve returned' };
    resolveService.main.mockImplementation(async () => {
      sequence.push('resolve');
      return outcome;
    });
    verdictService.main.mockImplementation(async () => {
      sequence.push('verdict');
    });

    await service.main('invoice-1', 'RE_IDENTIFICATION');

    expect(resolveService.main).toHaveBeenCalledWith({
      invoiceId: 'invoice-1',
      origin: 'RE_IDENTIFICATION',
    });
    expect(verdictService.main.mock.calls[0][0]).toBe(outcome);
    expect(sequence).toEqual(['resolve', 'verdict']);
  });

  it('does not run the verdict when resolve fails', async () => {
    resolveService.main.mockRejectedValue(new Error('resolve failed'));

    await expect(service.main('invoice-1', 'IDENTIFICATION')).rejects.toThrow('resolve failed');

    expect(verdictService.main).not.toHaveBeenCalled();
  });

  it('depends only on resolve and verdict: no OCR provider, so re-running never repeats the OCR', () => {
    const dependencies = Reflect.getMetadata(
      'design:paramtypes',
      BusinessPartnerPortalPurchaseInvoiceIdentificationService,
    );

    expect(dependencies).toEqual([
      BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService,
      BusinessPartnerPortalPurchaseInvoiceIdentificationVerdictService,
    ]);
  });
});
