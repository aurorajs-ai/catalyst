import {
  StorageAccountAzureFileManagerService,
  StorageAccountAzureSharedAccessSignatureService,
} from '@app/storage-account/azure';
import {
  StorageAccountFileManagerService,
  StorageAccountLocalFileManagerService,
} from '@app/storage-account/file-manager';
import {
  StorageAccountLocalSharedAccessSignatureService,
  StorageAccountSharedAccessSignatureService,
} from '@app/storage-account/shared-access-signature';
import { Provider } from '@nestjs/common';

// Composition point (D2): the ONLY file that statically imports BOTH the
// intra-BC Azure submodule (`@app/storage-account/azure`) and the Local
// services. Reads `STORAGE_ACCOUNT_PROVIDER` (default `local`) and produces
// the binding array `StorageAccountModule` spreads into its `providers`. The
// BC core keeps NO concrete-provider knowledge; adding a provider means
// adding its module + one more branch here (D3).
//
// Static registration (D3, decided): both concretes are statically imported,
// `useClass` picks one. Nest instantiates ONLY the selected class, so a
// `local` deployment never constructs the Azure services — a missing Azure
// connection string cannot break boot when the provider is `local`.
const isAzureProvider = process.env.STORAGE_ACCOUNT_PROVIDER === 'azure';

export const storageAccountProviderBindings: Provider[] = [
  {
    provide: StorageAccountFileManagerService,
    useClass: isAzureProvider
      ? StorageAccountAzureFileManagerService
      : StorageAccountLocalFileManagerService,
  },
  {
    provide: StorageAccountSharedAccessSignatureService,
    useClass: isAzureProvider
      ? StorageAccountAzureSharedAccessSignatureService
      : StorageAccountLocalSharedAccessSignatureService,
  },
];
