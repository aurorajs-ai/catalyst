import {
  FILE_STORAGE_PROVIDER,
  FileStorageError,
  type FileStorageCatalogProviders,
  type FileStorageProvider,
} from '@aurora/modules/file-storage/index.js';

import { toolsFileStorageBadRequest as badRequest } from './tools-file-storage-errors.function.js';

/**
 * Parses a PLAINTEXT secret with the parser of the provider's descriptor and maps the adapter's
 * `FileStorageError` to a 400 that names the offending field. Shared by the save path (after
 * decrypting) and the stateless unsaved test, so both reject exactly the same secrets. The
 * parser's message is the only text of the secret that reaches an error; any other error is a bug
 * and surfaces unchanged. An unknown provider is a 400 before the descriptor lookup: the unsaved
 * test skips `@ApplySchema`, so nothing else validates it there.
 *
 * @rule BR-TOOLS-FILE-STORAGE-001
 */
export function toolsFileStorageParseSecret(
  providers: FileStorageCatalogProviders,
  provider: string,
  plaintext: string,
): void {
  // `includes` over the values, not `in`: a name such as "toString" must not count as a provider.
  if (!(Object.values(FILE_STORAGE_PROVIDER) as string[]).includes(provider)) {
    throw badRequest(
      'tools.error.fileStorageProviderNotSupported',
      `Provider ${provider} is not supported`,
      { provider },
    );
  }

  try {
    providers.descriptor(provider as FileStorageProvider).parse(plaintext);
  } catch (error) {
    if (error instanceof FileStorageError) {
      throw badRequest(
        'tools.error.fileStorageSecretInvalid',
        `The secret is not valid: ${error.message}`,
        { detail: error.message },
      );
    }
    throw error;
  }
}
