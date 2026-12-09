import { ToolsFileStorage, ToolsFileStorageStatusEnum } from '@api/graphql.js';
import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import { ToolsUpdateFileStorageByIdService } from '@app/tools/file-storage/application/update/tools-update-file-storage-by-id.service.js';
import {
  FILE_STORAGE_ERROR_CODE,
  FileStorageCatalogProviders,
  type FileStorageConnectionTestResult,
  type FileStorageProvider,
} from '@aurora/modules/file-storage/index.js';
import { Crypt, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

import { toolsFileStorageNotFound } from '../functions/index.js';

/**
 * The one place a file storage connection test runs and its outcome becomes a status. Both callers
 * go through it: the `test-connection` handler of the tools screen and the writer adapter's
 * `testConnection` (the consumer's archive test), so the two cannot diverge. `write` never reaches
 * it, so a failed write cannot flip a verified file storage.
 *
 * The secret is decrypted here and handed only to the descriptor.
 *
 * @rule BR-TOOLS-FILE-STORAGE-002
 */
@Injectable()
export class ToolsFileStorageConnectionTestService {
  constructor(
    private readonly findByIdService: ToolsFindFileStorageByIdService,
    private readonly updateByIdService: ToolsUpdateFileStorageByIdService,
    private readonly fileStorageProviders: FileStorageCatalogProviders,
  ) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FileStorageConnectionTestResult> {
    // The PERSISTED record, read through the service (a handler's @Format would mask the secret).
    const fileStorage = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!fileStorage) throw toolsFileStorageNotFound(id);

    let secret: string | null;
    try {
      secret = Crypt.decryptWithAuroraPrivateKey(fileStorage.secret);
    } catch {
      secret = null;
    }

    // A secret this server cannot decrypt cannot work: the provider is never called.
    const result: FileStorageConnectionTestResult =
      secret === null
        ? { success: false, errorCode: FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS }
        : await this.fileStorageProviders
            .descriptor(fileStorage.provider as FileStorageProvider)
            .testConnection(secret);

    await this.record(fileStorage, result.success, constraint, handlerMeta);

    return result;
  }

  // The status is server-maintained: written through the service, which a client payload never reaches.
  private async record(
    fileStorage: ToolsFileStorage,
    success: boolean,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const status = success
      ? ToolsFileStorageStatusEnum.VERIFIED
      : ToolsFileStorageStatusEnum.CONNECTION_ERROR;
    // HR-PERSISTENCE-001: the delta is computed with Obj.diffAtomic, never Obj.diff.
    const delta = Obj.diffAtomic({ ...fileStorage, status }, fileStorage);

    if (Object.keys(delta).length === 0) return;

    await this.updateByIdService.main({ ...delta, id: fileStorage.id }, constraint, handlerMeta);
  }
}
