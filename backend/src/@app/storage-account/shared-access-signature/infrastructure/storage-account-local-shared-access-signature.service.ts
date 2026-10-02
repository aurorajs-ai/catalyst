import { Injectable } from '@nestjs/common';

import {
  storageAccountExtractPrivateRelativePathFromUrl,
  storageAccountSignPrivateUrl,
} from '@app/storage-account/shared/index.js';
import { StorageAccountSharedAccessSignatureService } from '../domain/index.js';

// Local (filesystem) shared-access-signature service. Unlike the legacy local
// implementation (a no-op returning the raw URL), this produces a REAL HMAC
// signed URL of the form `<url>?exp=<epochSeconds>&sig=<hexHmac>`, fail-closed.
@Injectable()
export class StorageAccountLocalSharedAccessSignatureService extends StorageAccountSharedAccessSignatureService {
  generateReadSharedAccessSignature(url: string, expiration: number): string {
    const relativePath = storageAccountExtractPrivateRelativePathFromUrl(url);
    const { exp, sig } = storageAccountSignPrivateUrl(relativePath, expiration);
    const separator = url.includes('?') ? '&' : '?';

    return `${url}${separator}exp=${exp}&sig=${sig}`;
  }
}
