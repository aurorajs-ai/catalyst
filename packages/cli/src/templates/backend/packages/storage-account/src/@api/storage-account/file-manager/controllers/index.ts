import { StorageAccountCopyFileManagerController } from './storage-account-copy-file-manager.controller.js';
import { StorageAccountGetBase64FileFileManagerController } from './storage-account-get-base64-file-file-manager.controller.js';
import { StorageAccountGetBase64FilesFileManagerController } from './storage-account-get-base64-files-file-manager.controller.js';
import { StorageAccountGetPrivateFileController } from './storage-account-get-private-file.controller.js';
import { StorageAccountUploadFileFileManagerController } from './storage-account-upload-file-file-manager.controller.js';
import { StorageAccountUploadFilesFileManagerController } from './storage-account-upload-files-file-manager.controller.js';

export * from './storage-account-copy-file-manager.controller.js';
export * from './storage-account-get-base64-file-file-manager.controller.js';
export * from './storage-account-get-base64-files-file-manager.controller.js';
export * from './storage-account-get-private-file.controller.js';
export * from './storage-account-upload-file-file-manager.controller.js';
export * from './storage-account-upload-files-file-manager.controller.js';

export const StorageAccountFileManagerApiControllers = [
  StorageAccountGetPrivateFileController,
  StorageAccountCopyFileManagerController,
  StorageAccountGetBase64FileFileManagerController,
  StorageAccountGetBase64FilesFileManagerController,
  StorageAccountUploadFileFileManagerController,
  StorageAccountUploadFilesFileManagerController,
];
