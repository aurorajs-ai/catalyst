import { StorageAccountSignedUrlAdapter } from '@bridges/storage-account/signed-url/adapters/index.js';
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/ports/index.js';
import { Provider } from '@nestjs/common';

export const storageAccountSignedUrlBridge: Provider = {
  provide: STORAGE_ACCOUNT_SIGNED_URL,
  useExisting: StorageAccountSignedUrlAdapter,
};
