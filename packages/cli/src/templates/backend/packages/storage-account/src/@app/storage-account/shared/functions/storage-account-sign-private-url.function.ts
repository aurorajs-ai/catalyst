import * as crypto from 'node:crypto';

import { storageAccountCanonicalizePrivatePath } from './storage-account-canonicalize-private-path.function.js';
import { storageAccountResolveSigningSecret } from './storage-account-resolve-signing-secret.function.js';

export interface StorageAccountPrivateUrlSignature {
  // Expiration as epoch SECONDS.
  exp: number;
  // HMAC-SHA256 hex digest over `<canonicalRelativePath>\n<exp>`.
  sig: string;
}

// Computes the `exp` (epoch seconds) and `sig` (HMAC-SHA256 hex) for a private
// file relative path. `expirationMs` is a duration in MILLISECONDS added to now.
// Fail-closed: canonicalization and secret resolution both throw, so an invalid
// path or a missing secret never yields a usable signature.
export function storageAccountSignPrivateUrl(
  relativePath: string,
  expirationMs: number,
): StorageAccountPrivateUrlSignature {
  const canonicalRelativePath = storageAccountCanonicalizePrivatePath(relativePath);
  const secret = storageAccountResolveSigningSecret();

  const exp = Math.floor((Date.now() + expirationMs) / 1000);
  const canonicalString = `${canonicalRelativePath}\n${exp}`;
  const sig = crypto.createHmac('sha256', secret).update(canonicalString).digest('hex');

  return { exp, sig };
}
