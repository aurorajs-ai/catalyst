import { boundedContexts, permissions } from '@app/storage-account/storage-account.seed.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { StorageAccountFileManagerAdapter } from '@bridges/storage-account/file-manager/adapters/index.js';
import { StorageAccountSignedUrlAdapter } from '@bridges/storage-account/signed-url/adapters/index.js';
import { storageAccountProviderBindings } from '@config/storage-account/index.js';
import { Module } from '@nestjs/common';

import {
  StorageAccountFileManagerApiControllers,
  StorageAccountFileManagerApiResolvers,
} from './file-manager/index.js';

@Module({
  imports: [SharedModule],
  controllers: [
    // Hand-written flow: the signature-gated private-file GET endpoint.
    ...StorageAccountFileManagerApiControllers,
  ],
  providers: [
    // Provider selector (D2): the composition point at `@config` hand-wires
    // each abstract contract (StorageAccountFileManagerService,
    // StorageAccountSharedAccessSignatureService) to a concrete provider —
    // this repo's Local implementation. Provider choice is a per-project code
    // decision made in that file, not an env var. This module owns NO
    // concrete-provider knowledge — only the binding array.
    ...storageAccountProviderBindings,
    ...StorageAccountFileManagerApiResolvers,
    // Cross-BC port adapter (D9, zero-leak variant): registered HERE (not in
    // BridgesModule) so it can inject the internal StorageAccountFileManagerService
    // intra-module. Only the adapter is exported below — the internal service
    // never leaves this module.
    StorageAccountFileManagerAdapter,
    // Cross-BC port adapter (D4, zero-leak variant): registered HERE so it can
    // inject the internal StorageAccountSharedAccessSignatureService
    // intra-module. Only the adapter is exported below — the internal SAS
    // service never leaves this module (HR-BRIDGES-002).
    StorageAccountSignedUrlAdapter,
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
  ],
  exports: [StorageAccountFileManagerAdapter, StorageAccountSignedUrlAdapter],
})
export class StorageAccountModule {}
