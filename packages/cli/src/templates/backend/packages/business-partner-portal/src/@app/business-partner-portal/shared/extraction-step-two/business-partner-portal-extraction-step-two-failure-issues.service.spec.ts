import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionDoubtReaderService } from './business-partner-portal-extraction-doubt-reader.service.js';
import { BusinessPartnerPortalExtractionStepTwoFailureIssuesService } from './business-partner-portal-extraction-step-two-failure-issues.service.js';

describe('BusinessPartnerPortalExtractionStepTwoFailureIssuesService', () => {
  const doubtReader = { main: vi.fn() };
  const findInvoiceService = { main: vi.fn() };
  let service: BusinessPartnerPortalExtractionStepTwoFailureIssuesService;

  const invoice = (isDoubtful: boolean, isDoubtResolved: boolean) => {
    doubtReader.main.mockResolvedValue({ isDoubtful });
    findInvoiceService.main.mockResolvedValue({ id: 'inv-1', isDoubtResolved });
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionStepTwoFailureIssuesService,
        { provide: BusinessPartnerPortalExtractionDoubtReaderService, useValue: doubtReader },
        {
          provide: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
          useValue: findInvoiceService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionStepTwoFailureIssuesService);
  });

  it('is EXTENDING_FAILED plus DOUBTFUL_DOCUMENT for a doubtful invoice nobody resolved', async () => {
    invoice(true, false);

    await expect(service.main('inv-1')).resolves.toEqual(['EXTENDING_FAILED', 'DOUBTFUL_DOCUMENT']);
  });

  it.each([
    ['a doubtful invoice whose doubt was resolved', true, true],
    ['an invoice that is not doubtful', false, false],
  ])('is only EXTENDING_FAILED for %s', async (_label, isDoubtful, isDoubtResolved) => {
    invoice(isDoubtful, isDoubtResolved);

    await expect(service.main('inv-1')).resolves.toEqual(['EXTENDING_FAILED']);
  });
});
