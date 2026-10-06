import * as crypto from 'node:crypto';

import { storageAccountCanonicalizePrivatePath } from './storage-account-canonicalize-private-path.function.js';
import { storageAccountResolveSigningSecret } from './storage-account-resolve-signing-secret.function.js';

// Verifies a private-URL signature. Designed to be called directly by the
// signature-gated REST GET controller (a later slice). It:
//   1. canonicalizes the requested path with the SAME function used to sign
//      (throws on a traversal attempt — defense in depth),
//   2. rejects an expired `exp`,
//   3. recomputes the HMAC (throws fail-closed if the secret is missing), and
//   4. compares the recomputed and provided signatures in CONSTANT TIME.
// Returns `true` only when every check passes.
export function storageAccountVerifyPrivateUrlSignature(
  relativePath: string,
  exp: number,
  sig: string,
): boolean {
  // Canonicalize first — a traversal attempt throws here.
  const canonicalRelativePath = storageAccountCanonicalizePrivatePath(relativePath);

  const nowInSeconds = Math.floor(Date.now() / 1000);
  if (!Number.isInteger(exp) || exp <= nowInSeconds) {
    return false;
  }

  // Recompute — reads the secret fail-closed (throws if missing/empty).
  const secret = storageAccountResolveSigningSecret();
  const canonicalString = `${canonicalRelativePath}\n${exp}`;
  const expected = crypto.createHmac('sha256', secret).update(canonicalString).digest('hex');

  const expectedBuffer = Buffer.from(expected, 'hex');
  const providedBuffer = Buffer.from(typeof sig === 'string' ? sig : '', 'hex');

  // `timingSafeEqual` throws when the buffers differ in length, so the length
  // guard runs first; the actual byte comparison is then always constant time.
  if (expectedBuffer.length === 0 || expectedBuffer.length !== providedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, providedBuffer);
}
