import { FileStorageCatalogProviders } from '@aurora/modules/file-storage/index.js';
import { Module, Provider } from '@nestjs/common';

import { FileStorageCatalogProvidersService } from './file-storage-catalog-providers.service.js';

// Composition point: the ONLY place that binds the abstract FileStorageCatalogProviders to its
// implementation, with a fixed useClass. Consumed by the `tools` file storage catalog.
export const fileStorageCatalogProviderBindings: Provider[] = [
  { provide: FileStorageCatalogProviders, useClass: FileStorageCatalogProvidersService },
];

@Module({
  providers: [...fileStorageCatalogProviderBindings],
  exports: [FileStorageCatalogProviders],
})
export class FileStorageCatalogProvidersModule {}
