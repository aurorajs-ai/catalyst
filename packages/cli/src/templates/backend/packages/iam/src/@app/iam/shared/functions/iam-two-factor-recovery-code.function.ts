import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { iamBase32Encode } from './iam-totp.function.js';

const RECOVERY_CODE_COUNT = 10;
const RECOVERY_CODE_BYTES = 10;

/**
 * Ten codes of 80 bits (10 random bytes = 16 base32 characters), shown as `XXXX-XXXX-XXXX-XXXX`.
 * 80 bits is what makes an unsalted SHA-256 digest safe to store: nobody can guess it offline.
 */
export function iamGenerateRecoveryCodes(): string[] {
  return Array.from({ length: RECOVERY_CODE_COUNT }, () =>
    iamBase32Encode(randomBytes(RECOVERY_CODE_BYTES)).match(/.{4}/g)!.join('-'),
  );
}

export function iamNormalizeRecoveryCode(input: string): string {
  return input.replace(/[\s-]/g, '').toUpperCase();
}

export function iamHashRecoveryCode(input: string): string {
  return createHash('sha256').update(iamNormalizeRecoveryCode(input)).digest('hex');
}

/** Position of `digest` among the stored ones, or -1. Every stored digest is compared in constant time. */
export function iamRecoveryDigestIndex(digests: string[], digest: string): number {
  const wanted = Buffer.from(digest, 'utf8');
  let found = -1;

  digests.forEach((stored, index) => {
    const candidate = Buffer.from(stored, 'utf8');
    if (candidate.length === wanted.length && timingSafeEqual(candidate, wanted)) found = index;
  });

  return found;
}
