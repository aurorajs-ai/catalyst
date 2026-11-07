import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import { BusinessPartnerPortalSupplierDocumentClassificationEnum as Classification } from '@api/graphql.js';
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalExtractionDoubtReaderService } from './business-partner-portal-extraction-doubt-reader.service.js';

describe('BusinessPartnerPortalExtractionDoubtReaderService', () => {
  const DOUBT_KEY =
    BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DOUBT_THRESHOLD;
  const getSupplierDocumentsService = { main: vi.fn() };
  const keyValueConfig = { getKeyValue: vi.fn(), setKeyValue: vi.fn() };
  const handlerMeta = { repositoryOptions: { transaction: 'TX' } };
  const snapshot = {
    header: { confidence: { supplierInvoiceNumber: 0.437, invoiceDate: 0.672, totalAmount: 0.99 } },
    positions: [],
  };
  let service: BusinessPartnerPortalExtractionDoubtReaderService;

  const classifiedAs = (classification: Classification | undefined) =>
    getSupplierDocumentsService.main.mockResolvedValue(classification ? [{ classification }] : []);

  beforeEach(async () => {
    vi.clearAllMocks();
    classifiedAs(Classification.DOUBTFUL);
    keyValueConfig.getKeyValue.mockResolvedValue(0.8);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalExtractionDoubtReaderService,
        {
          provide: BusinessPartnerPortalGetSupplierDocumentsService,
          useValue: getSupplierDocumentsService,
        },
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: keyValueConfig },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalExtractionDoubtReaderService);
  });

  it('reads the 1:1 supplier document of the invoice and reports the key fields under the threshold with their confidence', async () => {
    const result = await service.main('inv-1', snapshot as never, handlerMeta);

    expect(getSupplierDocumentsService.main).toHaveBeenCalledWith(
      { where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } }, limit: 1 },
      undefined,
      handlerMeta,
    );
    expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(DOUBT_KEY);
    expect(result).toEqual({
      isDoubtful: true,
      threshold: 0.8,
      fields: [
        { field: 'supplierInvoiceNumber', confidence: 0.437 },
        { field: 'invoiceDate', confidence: 0.672 },
      ],
    });
  });

  it('counts a missing or null confidence as 0, like the classifier', async () => {
    const result = await service.main(
      'inv-1',
      { header: { confidence: { invoiceDate: null, totalAmount: 0.99 } }, positions: [] } as never,
    );

    expect(result.fields).toEqual([
      { field: 'supplierInvoiceNumber', confidence: 0 },
      { field: 'invoiceDate', confidence: 0 },
    ]);
  });

  it.each([Classification.INVOICE, undefined])(
    'is not doubtful and does not read the threshold when the document is %s',
    async (classification) => {
      classifiedAs(classification);

      const result = await service.main('inv-1', snapshot as never);

      expect(result).toEqual({ isDoubtful: false, threshold: null, fields: [] });
      expect(keyValueConfig.getKeyValue).not.toHaveBeenCalled();
    },
  );

  it.each([null, undefined, 'x', Number.NaN])(
    'reports a null threshold and no fields when the key-value holds %j',
    async (value) => {
      keyValueConfig.getKeyValue.mockResolvedValue(value);

      const result = await service.main('inv-1', snapshot as never);

      expect(result).toEqual({ isDoubtful: true, threshold: null, fields: [] });
    },
  );

  it('reports no fields without a snapshot', async () => {
    const result = await service.main('inv-1', null);

    expect(result).toEqual({ isDoubtful: true, threshold: 0.8, fields: [] });
  });
});
