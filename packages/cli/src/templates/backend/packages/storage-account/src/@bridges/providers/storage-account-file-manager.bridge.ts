import { StorageAccountFileManagerAdapter } from '@bridges/storage-account/file-manager/adapters/index.js';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager/ports/index.js';
import { Provider } from '@nestjs/common';

export const storageAccountFileManagerBridge: Provider = {
  provide: STORAGE_ACCOUNT_FILE_MANAGER,
  useExisting: StorageAccountFileManagerAdapter,
};
