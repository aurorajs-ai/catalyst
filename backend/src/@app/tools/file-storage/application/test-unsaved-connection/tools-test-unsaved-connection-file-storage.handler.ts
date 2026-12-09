/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import {
  ToolsFileStorageConnectionTestResult,
  ToolsTestUnsavedConnectionFileStorageInput,
} from '@api/graphql.js';
import { ToolsTestUnsavedConnectionFileStorageDto } from '@api/tools/file-storage/index.js';
import { toolsFileStorageParseSecret } from '@app/tools/file-storage/shared/functions/index.js';
import {
  FileStorageCatalogProviders,
  type FileStorageProvider,
} from '@aurora/modules/file-storage/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ToolsTestUnsavedConnectionFileStorageHandler {
  // #region customizations
  // Only the provider catalog: no find or update service is injected on purpose, so this handler
  // cannot read or write a file storage row.
  constructor(private readonly fileStorageProviders: FileStorageCatalogProviders) {}
  // #endregion

  // No @ApplySchema on purpose: it would ENCRYPT the plaintext `secret` before `main()` runs (the
  // payload names coincide with aggregate fields), and the descriptor needs the plaintext. There is
  // no record to validate against either.
  /**
   * @rule BR-TOOLS-FILE-STORAGE-001
   * @rule BR-TOOLS-FILE-STORAGE-004
   */
  async main(
    payload: ToolsTestUnsavedConnectionFileStorageInput | ToolsTestUnsavedConnectionFileStorageDto,
    _constraint?: QueryStatement,
    _handlerMeta?: HandlerMeta,
  ): Promise<ToolsFileStorageConnectionTestResult> {
    // #region customizations
    // Parse first, exactly as a save would: an invalid secret never reaches the server.
    toolsFileStorageParseSecret(this.fileStorageProviders, payload.provider, payload.secret);

    // A refused credential or an unreachable server is the ANSWER of the test. Nothing is recorded.
    return await this.fileStorageProviders
      .descriptor(payload.provider as FileStorageProvider)
      .testConnection(payload.secret);
    // #endregion
  }
}
