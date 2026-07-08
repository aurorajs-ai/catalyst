import { StorageAccountFileManagerAdapter } from '@bridges/storage-account/file-manager/adapters';
import { STORAGE_ACCOUNT_FILE_MANAGER } from '@bridges/storage-account/file-manager/ports';
import { Provider } from '@nestjs/common';

export const storageAccountFileManagerBridge: Provider = {
  provide: STORAGE_ACCOUNT_FILE_MANAGER,
  useExisting: StorageAccountFileManagerAdapter,
};
