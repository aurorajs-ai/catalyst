/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalDrizzleSupplierDocumentRepository } from '@app/business-partner-portal/supplier-document/infrastructure/drizzle/business-partner-portal-drizzle-supplier-document.repository.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
  type StorageAccountFileManagerFileInput,
} from '@bridges/storage-account/file-manager/index.js';
import { TOOLS_AGENT_RUNNER, type IToolsAgentRunner } from '@bridges/tools/agent/index.js';
import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';

// #region AI customizations
/** What a row delete leaves behind for the caller: the stored file to remove once it commits. */
export interface BusinessPartnerPortalDeletedSupplierDocumentFile {
  supplierDocumentId: string;
  file: StorageAccountFileManagerFileInput;
}
// #endregion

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
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    @Inject(TOOLS_AGENT_RUNNER) private readonly agentRunner: IToolsAgentRunner,
    // #endregion
  ) {}

  // #region AI customizations
  /**
   * Deletes the row and then its stored file.
   *
   * @rule BR-BPP-SUPPLIER-DOCUMENT-019
   * @rule BR-BPP-SUPPLIER-DOCUMENT-022
   */
  // #endregion
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    // #region AI customizations
    // The row goes first: a file delete that fails must never resurrect or block the delete.
    const deleted = (await this.db.transaction(async (transaction) =>
      this.deleteRow(id, constraint, {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction },
      }),
    )) as BusinessPartnerPortalDeletedSupplierDocumentFile | undefined;

    if (deleted) await this.deleteStoredFile(deleted);
    // #endregion
  }

  // #region AI customizations
  /**
   * Deletes the row and erases the content of the agent runs that read the document, both in the
   * transaction `handlerMeta` carries, and returns the stored file descriptor for the caller to
   * remove after commit.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-090
   * @rule BR-BPP-SUPPLIER-DOCUMENT-019
   * @rule BR-BPP-SUPPLIER-DOCUMENT-020
   */
  async deleteRow(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalDeletedSupplierDocumentFile | undefined> {
    const supplierDocument = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!supplierDocument)
      throw new NotFoundException('BusinessPartnerPortalSupplierDocument not found');

    await this.agentRunner.eraseRuns(id, {
      transaction: handlerMeta?.repositoryOptions?.transaction,
    });
    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });

    if (!supplierDocument.file) return undefined;

    return { supplierDocumentId: supplierDocument.id, file: supplierDocument.file };
  }

  /**
   * Removes the stored file from the PRIVATE side. A failure is logged, never thrown: the blob is
   * then an orphan, not a dangling reference.
   *
   * @rule BR-BPP-SUPPLIER-DOCUMENT-019
   * @rule BR-BPP-SUPPLIER-DOCUMENT-022
   * @rule BR-BPP-SUPPLIER-DOCUMENT-020
   */
  async deleteStoredFile({
    supplierDocumentId,
    file,
  }: BusinessPartnerPortalDeletedSupplierDocumentFile): Promise<void> {
    const { filename, relativePathSegments, containerName, visibility } = file;

    try {
      await this.fileManager.deleteFile({
        filename,
        relativePathSegments,
        containerName,
        // Supplier-document files are always private (BR-BPP-SUPPLIER-DOCUMENT-022): without
        // the stored visibility the delete would target public storage and miss the file.
        visibility,
      });
    } catch (error) {
      this.logger.error(
        `Supplier document ${supplierDocumentId} was deleted but its file "${filename}" could not be removed from storage: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  // #endregion
}
