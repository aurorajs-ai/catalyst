import { StorageAccountCopyFileManagerResolver } from './storage-account-copy-file-manager.resolver';
import { StorageAccountGetBase64FileFileManagerResolver } from './storage-account-get-base64-file-file-manager.resolver';
import { StorageAccountGetBase64FilesFileManagerResolver } from './storage-account-get-base64-files-file-manager.resolver';
import { StorageAccountUploadFileFileManagerResolver } from './storage-account-upload-file-file-manager.resolver';
import { StorageAccountUploadFilesFileManagerResolver } from './storage-account-upload-files-file-manager.resolver';

export * from './storage-account-copy-file-manager.resolver';
export * from './storage-account-get-base64-file-file-manager.resolver';
export * from './storage-account-get-base64-files-file-manager.resolver';
export * from './storage-account-upload-file-file-manager.resolver';
export * from './storage-account-upload-files-file-manager.resolver';

export const StorageAccountFileManagerApiResolvers = [
  StorageAccountCopyFileManagerResolver,
  StorageAccountGetBase64FileFileManagerResolver,
  StorageAccountGetBase64FilesFileManagerResolver,
  StorageAccountUploadFileFileManagerResolver,
  StorageAccountUploadFilesFileManagerResolver,
];
