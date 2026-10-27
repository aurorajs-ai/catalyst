import { STORAGE_ACCOUNT_VISIBILITY } from '@bridges/storage-account/file-manager/index.js';
import { NotFoundException } from '@nestjs/common';
import { BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderHandler } from './business-partner-portal-download-supplier-document-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderHandler', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const file = {
    filename: 'stored-name.pdf',
    originFilename: 'Invoice 2026.pdf',
    mimetype: 'application/pdf',
    relativePathSegments: ['business-partner-portal', 'supplier-document'],
    containerName: 'documents',
    visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE,
    url: 'https://stale.example/signed?sig=old',
  };
  const findSupplierDocumentService = { main: vi.fn() };
  const fileManager = { readFile: vi.fn() };
  let handler: BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderHandler;

  beforeEach(() => {
    vi.clearAllMocks();
    handler = new BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderHandler(
      findSupplierDocumentService as never,
      fileManager as never,
    );
  });

  it('reads the private file at request time and returns bytes with the real mimetype and name', async () => {
    const bytes = Buffer.from('%PDF-1.7');
    findSupplierDocumentService.main.mockResolvedValue({ file });
    fileManager.readFile.mockResolvedValue(bytes);

    const result = await handler.main(INVOICE_ID);

    expect(findSupplierDocumentService.main).toHaveBeenCalledWith({
      where: { purchaseInvoiceHeaderId: { eq: INVOICE_ID } },
    });
    expect(fileManager.readFile).toHaveBeenCalledWith({
      filename: file.filename,
      relativePathSegments: file.relativePathSegments,
      containerName: file.containerName,
      visibility: file.visibility,
    });
    expect(result).toEqual({
      content: bytes,
      mimetype: 'application/pdf',
      originFilename: 'Invoice 2026.pdf',
    });
  });

  it('throws NotFoundException when no supplier document is linked to the id', async () => {
    findSupplierDocumentService.main.mockResolvedValue(undefined);

    await expect(handler.main(INVOICE_ID)).rejects.toThrow(NotFoundException);
    expect(fileManager.readFile).not.toHaveBeenCalled();
  });

  it('throws NotFoundException when the linked document has no file', async () => {
    findSupplierDocumentService.main.mockResolvedValue({ file: null });

    await expect(handler.main(INVOICE_ID)).rejects.toThrow(NotFoundException);
    expect(fileManager.readFile).not.toHaveBeenCalled();
  });
});
