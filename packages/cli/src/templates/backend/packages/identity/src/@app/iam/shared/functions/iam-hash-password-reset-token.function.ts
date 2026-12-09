import { createHash } from 'node:crypto';

/**
 * Digest stored in `IamUser.rememberToken` for a password-reset token. A fast unsalted hash is
 * enough: the token carries 256 random bits, so there is nothing to brute-force, and unlike
 * bcrypt the digest allows an exact lookup.
 */
export function iamHashPasswordResetToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
