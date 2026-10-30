import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager/index.js';
import { Test } from '@nestjs/testing';
import { UnrecoverableError } from 'bullmq';
import {
  BusinessPartnerPortalPurchaseInvoiceArchivePayloadService,
  type BusinessPartnerPortalPurchaseInvoiceArchiveSource,
} from './business-partner-portal-purchase-invoice-archive-payload.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceArchivePayloadService', () => {
  const findSupplierDocumentService = { main: vi.fn() };
  const fileManager = { readFile: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceArchivePayloadService;

  const source = (
    overrides: Partial<BusinessPartnerPortalPurchaseInvoiceArchiveSource> = {},
  ): BusinessPartnerPortalPurchaseInvoiceArchiveSource => ({
    id: 'inv-1',
    invoiceDate: '2026-10-15',
    supplierInvoiceNumber: 'F-1',
    legalEntityId: 'le-1',
    businessPartner: { externalId: 'S-1' },
    legalEntity: { externalId: '1000' },
    paymentMethod: { code: 'TRANSFER' },
    ...overrides,
  });

  const storedFile = {
    filename: 'stored-name.pdf',
    originFilename: 'original name.pdf',
    extension: 'pdf',
    mimetype: 'application/pdf',
    relativePathSegments: ['supplier-documents'],
    containerName: 'documents',
    visibility: 'PRIVATE',
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    findSupplierDocumentService.main.mockResolvedValue({ file: storedFile });
    fileManager.readFile.mockResolvedValue(Buffer.from('%PDF-1.7'));

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceArchivePayloadService,
        {
          provide: BusinessPartnerPortalFindSupplierDocumentService,
          useValue: findSupplierDocumentService,
        },
        { provide: STORAGE_ACCOUNT_FILE_MANAGER, useValue: fileManager },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceArchivePayloadService);
  });

  it('builds the payload from the SAP codes of the supplier, the legal entity and the payment method', async () => {
    const payload = await service.main(source());

    expect(payload).toEqual({
      invoiceId: 'inv-1',
      invoiceDate: '2026-10-15',
      supplierInvoiceNumber: 'F-1',
      supplierExternalId: 'S-1',
      legalEntityId: 'le-1',
      legalEntityExternalId: '1000',
      paymentMethodCode: 'TRANSFER',
      file: {
        content: Buffer.from('%PDF-1.7'),
        originFilename: 'original name.pdf',
        extension: 'pdf',
        mimetype: 'application/pdf',
      },
    });
  });

  it('reads the file of the supplier document linked to the invoice, through the descriptor it stored', async () => {
    await service.main(source());

    expect(findSupplierDocumentService.main).toHaveBeenCalledWith({
      where: { purchaseInvoiceHeaderId: { eq: 'inv-1' } },
    });
    expect(fileManager.readFile).toHaveBeenCalledWith({
      filename: 'stored-name.pdf',
      relativePathSegments: ['supplier-documents'],
      containerName: 'documents',
      visibility: 'PRIVATE',
    });
  });

  it('carries a null payment method code when the invoice has no payment method', async () => {
    const payload = await service.main(source({ paymentMethod: null }));

    expect(payload.paymentMethodCode).toBeNull();
  });

  it('carries a null supplier invoice number when it is missing or blank', async () => {
    expect(
      (await service.main(source({ supplierInvoiceNumber: null }))).supplierInvoiceNumber,
    ).toBeNull();
    expect(
      (await service.main(source({ supplierInvoiceNumber: '  ' }))).supplierInvoiceNumber,
    ).toBeNull();
  });

  describe('data the archive path cannot be built without', () => {
    it.each([
      ['invoiceDate', { invoiceDate: null }],
      ['the supplier external id', { businessPartner: { externalId: null } }],
      ['the supplier', { businessPartner: null }],
      ['the legal entity external id', { legalEntity: { externalId: null } }],
      ['the legal entity', { legalEntity: null }],
    ] satisfies [string, Partial<BusinessPartnerPortalPurchaseInvoiceArchiveSource>][])(
      'fails with an UnrecoverableError, before reading the file, when %s is missing',
      async (_name, overrides) => {
        await expect(service.main(source(overrides))).rejects.toBeInstanceOf(UnrecoverableError);
        expect(fileManager.readFile).not.toHaveBeenCalled();
      },
    );

    it('fails with an UnrecoverableError when the invoice has no stored document file', async () => {
      findSupplierDocumentService.main.mockResolvedValue({ file: null });

      await expect(service.main(source())).rejects.toBeInstanceOf(UnrecoverableError);
      expect(fileManager.readFile).not.toHaveBeenCalled();
    });

    it('fails with an UnrecoverableError when the invoice has no supplier document', async () => {
      findSupplierDocumentService.main.mockResolvedValue(undefined);

      await expect(service.main(source())).rejects.toBeInstanceOf(UnrecoverableError);
    });
  });

  it('lets a storage failure through as it is, so BullMQ retries it', async () => {
    const failure = new Error('storage unavailable');
    fileManager.readFile.mockRejectedValue(failure);

    const thrown = await service.main(source()).catch((error: unknown) => error);

    expect(thrown).toBe(failure);
    expect(thrown).not.toBeInstanceOf(UnrecoverableError);
  });
});
