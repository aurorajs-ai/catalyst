import type {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerFileInput,
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountFileManagerUploadProps,
} from '@app/storage-account/file-manager/index.js';
import { StorageAccountFileManagerService } from '@app/storage-account/file-manager/index.js';
import { Injectable } from '@nestjs/common';

import type { IStorageAccountFileManager } from '@bridges/storage-account/file-manager/ports/index.js';

/**
 * StorageAccountFileManagerAdapter
 *
 * Supplier-side adapter for the `storage-account/file-manager` cross-BC port
 * (D9, zero-leak variant). Registered in `StorageAccountModule` — not in
 * `BridgesModule` — mirroring `ToolsKeyValueSeederAdapter` / `IamPermissionWriterAdapter`.
 *
 * Pure pass-through: no mapping, the port DTOs ARE the internal service's own
 * domain types (write-port variant — see the port file for the ACL rationale).
 */
@Injectable()
export class StorageAccountFileManagerAdapter implements IStorageAccountFileManager {
  constructor(private readonly fileManagerService: StorageAccountFileManagerService) {}

  async uploadFiles(
    filePayloads: StorageAccountFileManagerFileUploadedInput[],
    props?: StorageAccountFileManagerUploadProps,
  ): Promise<StorageAccountFileManagerFile[]> {
    return this.fileManagerService.uploadFiles(filePayloads, props);
  }

  async deleteFile(filePayload: StorageAccountFileManagerFileInput): Promise<void> {
    return this.fileManagerService.deleteFile(filePayload);
  }

  async readFile(filePayload: StorageAccountFileManagerFileInput): Promise<Buffer> {
    return this.fileManagerService.readFile(filePayload);
  }
}
