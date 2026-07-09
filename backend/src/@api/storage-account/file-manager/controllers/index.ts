import { StorageAccountCopyFileManagerController } from './storage-account-copy-file-manager.controller';
import { StorageAccountGetBase64FileFileManagerController } from './storage-account-get-base64-file-file-manager.controller';
import { StorageAccountGetBase64FilesFileManagerController } from './storage-account-get-base64-files-file-manager.controller';
import { StorageAccountGetPrivateFileController } from './storage-account-get-private-file.controller';
import { StorageAccountUploadFileFileManagerController } from './storage-account-upload-file-file-manager.controller';
import { StorageAccountUploadFilesFileManagerController } from './storage-account-upload-files-file-manager.controller';

export * from './storage-account-copy-file-manager.controller';
export * from './storage-account-get-base64-file-file-manager.controller';
export * from './storage-account-get-base64-files-file-manager.controller';
export * from './storage-account-get-private-file.controller';
export * from './storage-account-upload-file-file-manager.controller';
export * from './storage-account-upload-files-file-manager.controller';

export const StorageAccountFileManagerApiControllers = [
  StorageAccountGetPrivateFileController,
  StorageAccountCopyFileManagerController,
  StorageAccountGetBase64FileFileManagerController,
  StorageAccountGetBase64FilesFileManagerController,
  StorageAccountUploadFileFileManagerController,
  StorageAccountUploadFilesFileManagerController,
];
