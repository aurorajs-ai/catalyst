import { BusinessPartnerPortalSupplierDocumentClassificationEnum as Classification } from '@api/graphql.js';
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionDoubtReaderService } from './business-partner-portal-extraction-doubt-reader.service.js';

describe('BusinessPartnerPortalExtractionDoubtReaderService', () => {
  const getSupplierDocumentsService = { main: vi.fn() };
  const handlerMeta = { repositoryOptions: { transaction: 'TX' } };
  let service: BusinessPartnerPortalExtractionDoubtReaderService;

  const classifiedAs = (classification: Classification | undefined) =>
    getSupplierDocumentsService.main.mockResolvedValue(classification ? [{ classification }] : []);

  beforeEach(async () => {
    vi.clearAllMocks();
    classifiedAs(Classification.DOUBTFUL);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionDoubtReaderService,
        {
          provide: BusinessPartnerPortalGetSupplierDocumentsService,
          useValue: getSupplierDocumentsService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionDoubtReaderService);
  });

  it('reads the 1:1 supplier document of the invoice, with the handler meta of the caller', async () => {
    await service.main('inv-1', handlerMeta);

    expect(getSupplierDocumentsService.main).toHaveBeenCalledWith(
      { where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } }, limit: 1 },
      undefined,
      handlerMeta,
    );
  });

  it('is doubtful when the document is classified DOUBTFUL', async () => {
    expect(await service.main('inv-1')).toEqual({ isDoubtful: true });
  });

  it.each([Classification.INVOICE, Classification.NOT_INVOICE, undefined])(
    'is not doubtful when the document is %s',
    async (classification) => {
      classifiedAs(classification);

      expect(await service.main('inv-1')).toEqual({ isDoubtful: false });
    },
  );
});
