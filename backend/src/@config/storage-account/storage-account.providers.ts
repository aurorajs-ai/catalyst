import {
  StorageAccountFileManagerService,
  StorageAccountLocalFileManagerService,
} from '@app/storage-account/file-manager/index.js';
import {
  StorageAccountLocalSharedAccessSignatureService,
  StorageAccountSharedAccessSignatureService,
} from '@app/storage-account/shared-access-signature/index.js';
import { Provider } from '@nestjs/common';

// Composition point (D2): the ONLY file that wires each abstract contract
// (StorageAccountFileManagerService, StorageAccountSharedAccessSignatureService)
// to a concrete provider. Provider selection is a PROJECT decision made HERE,
// in code, not by an env var — this repo wires Local. The BC core keeps NO
// concrete-provider knowledge; `StorageAccountModule` only spreads the
// binding array below.
//
// Adopting Azure (D3): replace the Local imports above and the `useClass`
// values below with `StorageAccountAzureFileManagerService` /
// `StorageAccountAzureSharedAccessSignatureService` from
// `@app/storage-account/azure` — see `catalyst-provider-composition` SKILL.md
// for the swap recipe. That submodule stays compiled and tested as an
// available capability even while unwired; nothing outside its own specs
// imports it today, so `@azure/storage-blob` never loads at boot.
export const storageAccountProviderBindings: Provider[] = [
  {
    provide: StorageAccountFileManagerService,
    useClass: StorageAccountLocalFileManagerService,
  },
  {
    provide: StorageAccountSharedAccessSignatureService,
    useClass: StorageAccountLocalSharedAccessSignatureService,
  },
];
