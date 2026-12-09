import { ToolsFindFileStorageByIdService } from '@app/tools/file-storage/application/find/tools-find-file-storage-by-id.service.js';
import {
  FILE_STORAGE_ERROR_CODE,
  FileStorageCatalogProviders,
  FileStorageError,
  type FileStorageConnectionTestResult,
  type FileStorageProvider,
  type FileStorageWriteRequest,
  type FileStorageWriteResult,
} from '@aurora/modules/file-storage/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

import { toolsFileStorageNotFound } from '../functions/index.js';
import { ToolsFileStorageConnectionTestService } from './tools-file-storage-connection-test.service.js';

// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

/**
 * A relative path is POSIX, has no empty segment (so no leading or trailing `/` and no `//`), no `.`
 * or `..` segment and no `\` or control character. That keeps every write inside the file storage
 * root. A path that breaks these rules is a bug of the caller, not an expected failure.
 */
function assertRelativePath(path: string): void {
  const valid =
    path !== '' &&
    !path.includes('\\') &&
    !CONTROL_CHARACTERS.test(path) &&
    path.split('/').every((segment) => segment !== '' && segment !== '.' && segment !== '..');

  if (!valid) {
    throw new Error(
      'The file storage path must be relative, use "/" separators and have no empty, "." or ".." segment',
    );
  }
}

/**
 * The single writer of the `tools/file-storage` catalog, used by the writer adapter. The secret is
 * decrypted here and handed straight to the descriptor; it never leaves `tools` and never appears
 * in an error. It never writes a status: a failed write is the consumer's problem, and only a
 * connection test (`ToolsFileStorageConnectionTestService`) changes it.
 */
@Injectable()
export class ToolsFileStorageWriterService {
  constructor(
    private readonly findByIdService: ToolsFindFileStorageByIdService,
    private readonly fileStorageProviders: FileStorageCatalogProviders,
    private readonly connectionTestService: ToolsFileStorageConnectionTestService,
  ) {}

  async write(
    fileStorageId: string,
    request: FileStorageWriteRequest,
  ): Promise<FileStorageWriteResult> {
    assertRelativePath(request.path);

    const fileStorage = await this.findByIdService.main(fileStorageId);

    if (!fileStorage) throw toolsFileStorageNotFound(fileStorageId);

    let secret: string | null;
    try {
      secret = Crypt.decryptWithAuroraPrivateKey(fileStorage.secret);
    } catch {
      secret = null;
    }

    if (secret === null) {
      throw new FileStorageError(
        FILE_STORAGE_ERROR_CODE.INVALID_CREDENTIALS,
        'The stored secret cannot be decrypted',
      );
    }

    return await this.fileStorageProviders
      .descriptor(fileStorage.provider as FileStorageProvider)
      .write(secret, request);
  }

  async testConnection(fileStorageId: string): Promise<FileStorageConnectionTestResult> {
    return await this.connectionTestService.main(fileStorageId);
  }
}
