/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalDrizzleSupplierDocumentRepository } from '@app/business-partner-portal/supplier-document/infrastructure/drizzle/business-partner-portal-drizzle-supplier-document.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
} from '@bridges/storage-account/file-manager/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteSupplierDocumentByIdService {
  // #region AI customizations
  private readonly logger = new Logger(BusinessPartnerPortalDeleteSupplierDocumentByIdService.name);
  // #endregion

  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSupplierDocumentRepository,
    // #region AI customizations
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER)
    private readonly fileManager: IStorageAccountFileManager,
    // #endregion
  ) {}

  // #region AI customizations
  /**
   * Deletes the row and then its stored file.
   *
   * @rule BR-BPP-SUPPLIER-DOCUMENT-019
   * @rule BR-BPP-SUPPLIER-DOCUMENT-004
   */
  // #endregion
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const supplierDocument = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(supplierDocument.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });

    // #region AI customizations
    // The row goes first: a file delete that fails must never resurrect or block the delete, so
    // it is logged and swallowed (the blob is then an orphan, not a dangling reference).
    if (!supplierDocument.file) return;

    const { filename, relativePathSegments, containerName, visibility } = supplierDocument.file;
    try {
      await this.fileManager.deleteFile({
        filename,
        relativePathSegments,
        containerName,
        // Supplier-document files are always private (BR-BPP-SUPPLIER-DOCUMENT-004): without
        // the stored visibility the delete would target public storage and miss the file.
        visibility,
      });
    } catch (error) {
      this.logger.error(
        `Supplier document ${supplierDocument.id} was deleted but its file "${filename}" could not be removed from storage: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    // #endregion
  }
}
