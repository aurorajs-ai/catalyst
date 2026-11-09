import { FileStorageDescriptor, FileStorageProvider } from './file-storage.types.js';

/**
 * The secret parser, template and write path of every provider, looked up by provider name alone.
 * An abstract class doubles as the DI token `@config/file-storage` binds, so a consumer such as the
 * `tools` catalog never imports an adapter or `@config` (HR-PORTS-001).
 */
export abstract class FileStorageCatalogProviders {
  abstract descriptor(provider: FileStorageProvider): FileStorageDescriptor;
}
