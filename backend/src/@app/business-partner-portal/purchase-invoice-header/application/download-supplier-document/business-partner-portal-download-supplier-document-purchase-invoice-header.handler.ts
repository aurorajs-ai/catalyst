/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen: the handler returns the file bytes read through the
 * file-manager port, not a generated operation result.
 */
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
  type StorageAccountFileManagerFile,
} from '@bridges/storage-account/file-manager/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';

export interface BusinessPartnerPortalDownloadedSupplierDocument {
  content: Buffer;
  mimetype: string;
  originFilename: string;
}

/**
 * Returns the bytes of the private file of the supplier document linked to an invoice. The file is
 * read through the file-manager port on every call: no stored or signed address is involved, so
 * nothing in the result can expire. Both an unknown invoice and an invoice without a document
 * answer 404, because the lookup is by the document's `purchaseInvoiceHeaderId`.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-022
 */
@Injectable()
export class BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderHandler {
  constructor(
    private readonly findSupplierDocumentService: BusinessPartnerPortalFindSupplierDocumentService,
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER) private readonly fileManager: IStorageAccountFileManager,
  ) {}

  async main(invoiceId: string): Promise<BusinessPartnerPortalDownloadedSupplierDocument> {
    const document = await this.findSupplierDocumentService.main({
      where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
    });
    const file = document?.file as StorageAccountFileManagerFile | null | undefined;

    if (!file) {
      throw new NotFoundException(
        `The purchase invoice with id: ${invoiceId} has no supplier document file`,
      );
    }

    const content = await this.fileManager.readFile({
      filename: file.filename,
      relativePathSegments: file.relativePathSegments,
      containerName: file.containerName,
      visibility: file.visibility,
    });

    return { content, mimetype: file.mimetype, originFilename: file.originFilename };
  }
}
