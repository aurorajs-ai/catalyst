import { StorageAccountCopyFileManagerResolver } from './storage-account-copy-file-manager.resolver.js';
import { StorageAccountGetBase64FileFileManagerResolver } from './storage-account-get-base64-file-file-manager.resolver.js';
import { StorageAccountGetBase64FilesFileManagerResolver } from './storage-account-get-base64-files-file-manager.resolver.js';
import { StorageAccountUploadFileFileManagerResolver } from './storage-account-upload-file-file-manager.resolver.js';
import { StorageAccountUploadFilesFileManagerResolver } from './storage-account-upload-files-file-manager.resolver.js';

export * from './storage-account-copy-file-manager.resolver.js';
export * from './storage-account-get-base64-file-file-manager.resolver.js';
export * from './storage-account-get-base64-files-file-manager.resolver.js';
export * from './storage-account-upload-file-file-manager.resolver.js';
export * from './storage-account-upload-files-file-manager.resolver.js';

export const StorageAccountFileManagerApiResolvers = [
  StorageAccountCopyFileManagerResolver,
  StorageAccountGetBase64FileFileManagerResolver,
  StorageAccountGetBase64FilesFileManagerResolver,
  StorageAccountUploadFileFileManagerResolver,
  StorageAccountUploadFilesFileManagerResolver,
];
