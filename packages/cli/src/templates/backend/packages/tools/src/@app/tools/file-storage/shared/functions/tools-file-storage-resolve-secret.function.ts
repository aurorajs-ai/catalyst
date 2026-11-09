import {
  FileStorageError,
  type FileStorageCatalogProviders,
  type FileStorageProvider,
} from '@aurora/modules/file-storage/index.js';
import { Crypt } from '@aurorajs.dev/core-back';

import { toolsFileStorageBadRequest as badRequest } from './tools-file-storage-errors.function.js';

type Row = Record<string, string | null | undefined>;

/**
 * Applies the secret rules of a create or update-by-id to a payload that already went through
 * `@ApplySchema` (so a secret arrives ENCRYPTED and a status never; the secret is non-nullable with
 * a minimum length, so an empty one is rejected there and never reaches this function): a new
 * secret is parsed by its descriptor — the adapter's own parser — and marks the file storage
 * CONFIGURED; an omitted secret leaves the stored secret and status untouched; a changed
 * provider, or a create, needs a new secret in the same request. Throws before anything is written.
 *
 * The parser's message names the offending field and never a value; it is the only text of the
 * secret that reaches an error.
 *
 * @rule BR-TOOLS-FILE-STORAGE-001
 * @rule BR-TOOLS-FILE-STORAGE-002
 */
export function toolsFileStorageResolveSecret<T extends object>(
  providers: FileStorageCatalogProviders,
  persisted: object | null,
  payload: T,
): T {
  const incoming = payload as Row;
  const stored = (persisted ?? {}) as Row;
  const resolved: Row = { ...incoming };
  const provider = 'provider' in incoming ? incoming.provider : stored.provider;
  const newSecret = incoming.secret;

  if (typeof newSecret !== 'string') {
    if (provider && provider !== stored.provider) {
      throw badRequest(
        'tools.error.fileStorageProviderChangeRequiresSecret',
        'Changing the provider requires a new secret',
        {},
      );
    }
    delete resolved.secret;
    return resolved as T;
  }

  if (!provider) {
    throw badRequest(
      'tools.error.fileStorageSecretWithoutProvider',
      'A secret was sent without a provider',
      {},
    );
  }

  // `@ApplySchema` already encrypted the secret; the parser needs the plaintext.
  const plaintext = Crypt.decryptWithAuroraPrivateKey(newSecret);

  try {
    providers.descriptor(provider as FileStorageProvider).parse(plaintext ?? '');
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

  resolved.status = 'CONFIGURED';

  return resolved as T;
}
