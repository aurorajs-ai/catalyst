import {
  StorageAccountAzureFileManagerService,
  StorageAccountFileManagerService,
  StorageAccountLocalFileManagerService,
} from '@app/storage-account/file-manager';
import {
  StorageAccountAzureSharedAccessSignatureService,
  StorageAccountLocalSharedAccessSignatureService,
  StorageAccountSharedAccessSignatureService,
} from '@app/storage-account/shared-access-signature';
import { SharedModule } from '@aurora/shared.module';
import { StorageAccountFileManagerAdapter } from '@bridges/storage-account/file-manager/adapters';
import { StorageAccountSignedUrlAdapter } from '@bridges/storage-account/signed-url/adapters';
import { Module } from '@nestjs/common';

import {
  StorageAccountFileManagerApiControllers,
  StorageAccountFileManagerApiResolvers,
} from './file-manager';
import { StorageAccountSeeder } from './storage-account.seeder';

// Provider selector (D2): binds each abstract contract to its Local or Azure
// implementation based on `STORAGE_ACCOUNT_PROVIDER` (default `local`). The
// conditional `useClass` means ONLY the selected class is instantiated, so a
// `local` deployment never constructs the Azure services — a missing Azure
// connection string cannot break boot when the provider is `local`.
const isAzureProvider = process.env.STORAGE_ACCOUNT_PROVIDER === 'azure';

@Module({
  imports: [SharedModule],
  controllers: [
    // Hand-written flow: the signature-gated private-file GET endpoint.
    ...StorageAccountFileManagerApiControllers,
  ],
  providers: [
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
    ...StorageAccountFileManagerApiResolvers,
    // Cross-BC port adapter (D9, zero-leak variant): registered HERE (not in
    // BridgesModule) so it can inject the internal StorageAccountFileManagerService
    // intra-module. Only the adapter is exported below — the internal service
    // never leaves this module.
    StorageAccountFileManagerAdapter,
    // Cross-BC port adapter (D4, zero-leak variant): registered HERE so it can
    // inject the internal StorageAccountSharedAccessSignatureService
    // intra-module. Only the adapter is exported below — the internal SAS
    // service never leaves this module (HR-BRIDGES-001).
    StorageAccountSignedUrlAdapter,
    // IAM seed (D10): bounded context + 3 permissions via @bridges/iam write ports.
    StorageAccountSeeder,
  ],
  exports: [StorageAccountFileManagerAdapter, StorageAccountSignedUrlAdapter],
})
export class StorageAccountModule {}
