import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/index.js';
import {
  iag7BuildArchiveFilename,
  iag7BuildArchiveRemotePath,
} from '@app/iag7/purchase-invoice/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceArchiveError,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE as CODE,
  type BusinessPartnerPortalPurchaseInvoiceArchiveAcknowledgement,
  type BusinessPartnerPortalPurchaseInvoiceArchiveConnectionTestResult,
  type BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode,
  type BusinessPartnerPortalPurchaseInvoiceArchivePayload,
  type IBusinessPartnerPortalPurchaseInvoiceArchiver,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import {
  FILE_STORAGE_CONFLICT_STRATEGY,
  FILE_STORAGE_ERROR_CODE,
  FileStorageError,
  TOOLS_FILE_STORAGE_WRITER,
  type FileStorageErrorCode,
  type IToolsFileStorageWriter,
} from '@bridges/tools/file-storage/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { Readable } from 'node:stream';

// TARGET_EXISTS has no entry: the archiver writes with `overwrite`, so it can only be a bug.
const CODE_OF_WRITER_ERROR: Partial<
  Record<FileStorageErrorCode, BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode>
> = {
  [FILE_STORAGE_ERROR_CODE.INVALID_SECRET]: CODE.CONFIGURATION_INCOMPLETE,
  [FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS]: CODE.INVALID_CREDENTIALS,
  [FILE_STORAGE_ERROR_CODE.HOST_KEY_MISMATCH]: CODE.HOST_KEY_MISMATCH,
  [FILE_STORAGE_ERROR_CODE.CONNECTION_FAILED]: CODE.CONNECTION_FAILED,
  [FILE_STORAGE_ERROR_CODE.WRITE_FAILED]: CODE.UPLOAD_FAILED,
};

/**
 * The `iag7` adapter of the portal's "archive purchase invoice" port: it archives the invoice file
 * in the file storage linked to its legal entity (`archiveFileStorageId`), through the tools write
 * port. The anti-corruption layer owns the IAG7 conventions, so the portal stays archive-agnostic:
 *
 * - the file goes to `tin/YYYY/MM/supplier/legalEntity[/paymentMethod]/<number>_<invoiceId>.<ext>`
 *   relative to the file storage root, built from the TIN of the legal entity and the SAP codes of
 *   the payload, with every value sanitized as one level;
 * - a legal entity without a file storage fails as an incomplete configuration, before any call;
 * - the failure codes of the tools port become the archive codes of the portal.
 *
 * It writes with `overwrite`, so a retry after a confirmed write replaces the same file and nothing
 * is ever deleted. The adapter reads the legal entity through its find service, an internal service of
 * the base portal (HR-BRIDGES-004, E3: the dependency points from this optional side to the base).
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-058
 */
@Injectable()
export class Iag7PurchaseInvoiceArchiverAdapter implements IBusinessPartnerPortalPurchaseInvoiceArchiver {
  readonly isEnabled = true;

  constructor(
    private readonly findLegalEntityById: BusinessPartnerPortalFindLegalEntityByIdService,
    @Inject(TOOLS_FILE_STORAGE_WRITER) private readonly fileStorageWriter: IToolsFileStorageWriter,
  ) {}

  async archive(
    payload: BusinessPartnerPortalPurchaseInvoiceArchivePayload,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceArchiveAcknowledgement> {
    const { fileStorageId, tin } = await this.resolveArchiveTarget(payload.legalEntityId);
    const path = iag7BuildArchiveRemotePath({
      legalEntityTin: tin,
      invoiceDate: payload.invoiceDate,
      supplierExternalId: payload.supplierExternalId,
      legalEntityExternalId: payload.legalEntityExternalId,
      paymentMethodCode: payload.paymentMethodCode,
      filename: iag7BuildArchiveFilename({
        supplierInvoiceNumber: payload.supplierInvoiceNumber,
        invoiceId: payload.invoiceId,
        extension: payload.file.extension,
      }),
    });

    try {
      const written = await this.fileStorageWriter.write(fileStorageId, {
        path,
        content: Readable.from(payload.file.content),
        onConflict: FILE_STORAGE_CONFLICT_STRATEGY.OVERWRITE,
      });

      return { remotePath: written.providerRef ?? written.path };
    } catch (error) {
      throw this.toPortError(error);
    }
  }

  async testConnection(
    legalEntityId: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceArchiveConnectionTestResult> {
    let fileStorageId: string;
    try {
      ({ fileStorageId } = await this.resolveArchiveTarget(legalEntityId));
    } catch (error) {
      // No file storage is the ANSWER of the test: nothing is contacted and no status changes.
      return { success: false, errorCode: this.toPortError(error).code };
    }

    const result = await this.fileStorageWriter.testConnection(fileStorageId);

    if (result.success) return { success: true };

    return { success: false, errorCode: this.codeOf(result.errorCode) };
  }

  private async resolveArchiveTarget(
    legalEntityId: string,
  ): Promise<{ fileStorageId: string; tin: string }> {
    const legalEntity = await this.findLegalEntityById.main(legalEntityId);

    if (legalEntity?.archiveFileStorageId) {
      return { fileStorageId: legalEntity.archiveFileStorageId, tin: legalEntity.tin };
    }

    throw new BusinessPartnerPortalPurchaseInvoiceArchiveError(
      'The legal entity has no archive file storage configured',
      { code: CODE.CONFIGURATION_INCOMPLETE },
    );
  }

  /** The failures of the port stay as they are, the writer's are translated, anything else is a bug. */
  private toPortError(error: unknown): BusinessPartnerPortalPurchaseInvoiceArchiveError {
    if (error instanceof BusinessPartnerPortalPurchaseInvoiceArchiveError) return error;

    if (error instanceof FileStorageError && CODE_OF_WRITER_ERROR[error.code]) {
      return new BusinessPartnerPortalPurchaseInvoiceArchiveError(error.message, {
        code: CODE_OF_WRITER_ERROR[error.code]!,
      });
    }

    throw error;
  }

  private codeOf(
    writerCode: FileStorageErrorCode | undefined,
  ): BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode {
    const code = writerCode && CODE_OF_WRITER_ERROR[writerCode];

    if (code) return code;

    throw new Error(`The file storage connection test answered an unexpected code: ${writerCode}`);
  }
}
