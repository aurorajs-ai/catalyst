import { Injectable } from '@nestjs/common';

import {
  FILE_STORAGE_PROVIDER,
  FileStorageCatalogProviders,
  FileStorageDescriptor,
  FileStorageProvider,
} from '@aurora/modules/file-storage/index.js';
import { sftpDescriptor } from '@aurora/modules/file-storage/sftp/index.js';

// Total over the provider set: a declared provider without a descriptor fails type checking.
const DESCRIPTORS: Record<FileStorageProvider, FileStorageDescriptor> = {
  [FILE_STORAGE_PROVIDER.SFTP]: sftpDescriptor,
};

/** Looks descriptors up by provider only; it has no fallback and reads no environment. */
@Injectable()
export class FileStorageCatalogProvidersService extends FileStorageCatalogProviders {
  descriptor(provider: FileStorageProvider): FileStorageDescriptor {
    return DESCRIPTORS[provider];
  }
}
