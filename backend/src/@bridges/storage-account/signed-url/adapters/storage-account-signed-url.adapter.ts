import {
  storageAccountApplySharedAccessSignatureFunction,
  StorageAccountSharedAccessSignatureService,
} from '@app/storage-account/shared-access-signature/index.js';
import { Injectable } from '@nestjs/common';

import type { IStorageAccountSignedUrl } from '@bridges/storage-account/signed-url/ports/index.js';

/**
 * StorageAccountSignedUrlAdapter
 *
 * Supplier-side adapter for the `storage-account/signed-url` cross-BC port
 * (D4, zero-leak variant). Registered in `StorageAccountModule` — not in
 * `BridgesModule` — mirroring `StorageAccountFileManagerAdapter`.
 *
 * This is the FIRST producer for `StorageAccountSharedAccessSignatureService
 * .generateReadSharedAccessSignature`, turning the previously dead-code
 * signing chain live. Delegates via
 * `storageAccountApplySharedAccessSignatureFunction`, which is fail-closed:
 * any signing error propagates, never a raw/unsigned URL.
 */
@Injectable()
export class StorageAccountSignedUrlAdapter implements IStorageAccountSignedUrl {
  constructor(
    private readonly sharedAccessSignatureService: StorageAccountSharedAccessSignatureService,
  ) {}

  signReadUrl(url: string, expiration: number): string {
    return storageAccountApplySharedAccessSignatureFunction(
      url,
      this.sharedAccessSignatureService,
      {
        expiration,
      },
    );
  }
}
