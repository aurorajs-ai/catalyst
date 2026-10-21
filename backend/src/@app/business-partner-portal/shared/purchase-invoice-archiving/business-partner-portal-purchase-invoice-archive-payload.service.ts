// Leaf paths, like the other invoice services of `shared/`: a module barrel here risks the require
// cycles documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceArchivePayload } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
  type StorageAccountFileManagerFile,
} from '@bridges/storage-account/file-manager/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { UnrecoverableError } from 'bullmq';

/** The invoice fields the payload reads, with the supplier, legal entity and payment method loaded. */
export interface BusinessPartnerPortalPurchaseInvoiceArchiveSource {
  id: string;
  invoiceDate?: string | null;
  supplierInvoiceNumber?: string | null;
  legalEntityId?: string | null;
  businessPartner?: { externalId?: string | null } | null;
  legalEntity?: { externalId?: string | null } | null;
  paymentMethod?: { code?: string | null } | null;
}

/**
 * Builds the neutral payload the archive port receives, from persisted data, on every attempt: the
 * SAP codes of the supplier and the legal entity (`externalId`), the code of the payment method and
 * the bytes of the original document, read server-side through the file-manager port.
 *
 * An invoice without `invoiceDate`, supplier `externalId`, legal entity `externalId` or stored
 * document file cannot form its archive path, and a retry would only repeat the answer, so the build
 * fails with a non-retryable error before the file is read. A storage failure is NOT unrecoverable:
 * it is rethrown as it is and BullMQ retries it.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceArchivePayloadService {
  constructor(
    private readonly findSupplierDocumentService: BusinessPartnerPortalFindSupplierDocumentService,
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER) private readonly fileManager: IStorageAccountFileManager,
  ) {}

  async main(
    invoice: BusinessPartnerPortalPurchaseInvoiceArchiveSource,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceArchivePayload> {
    const { id: invoiceId } = invoice;

    if (!invoice.invoiceDate) throw this.cannotArchive(invoiceId, 'invoiceDate');

    const supplierExternalId = invoice.businessPartner?.externalId;
    if (!supplierExternalId) throw this.cannotArchive(invoiceId, 'supplier external id');

    const { legalEntityId } = invoice;
    if (!legalEntityId) throw this.cannotArchive(invoiceId, 'legal entity');

    const legalEntityExternalId = invoice.legalEntity?.externalId;
    if (!legalEntityExternalId) throw this.cannotArchive(invoiceId, 'legal entity external id');

    const document = await this.findSupplierDocumentService.main({
      where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
    });
    const file = document?.file as StorageAccountFileManagerFile | null | undefined;
    if (!file) throw this.cannotArchive(invoiceId, 'stored document file');

    const content = await this.fileManager.readFile({
      filename: file.filename,
      relativePathSegments: file.relativePathSegments,
      containerName: file.containerName,
      visibility: file.visibility,
    });

    return {
      invoiceId,
      invoiceDate: invoice.invoiceDate,
      supplierInvoiceNumber: invoice.supplierInvoiceNumber?.trim() || null,
      supplierExternalId,
      legalEntityId,
      legalEntityExternalId,
      paymentMethodCode: invoice.paymentMethod?.code ?? null,
      file: {
        content,
        originFilename: file.originFilename,
        extension: file.extension,
        mimetype: file.mimetype,
      },
    };
  }

  private cannotArchive(invoiceId: string, missing: string): UnrecoverableError {
    return new UnrecoverableError(
      `Purchase invoice ${invoiceId} has no ${missing}, so it cannot be archived`,
    );
  }
}
