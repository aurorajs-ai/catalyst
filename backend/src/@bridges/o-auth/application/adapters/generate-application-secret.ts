import { randomBytes } from 'node:crypto';

/**
 * Generates a cryptographically strong random secret for an OAuthApplication.
 *
 * Produces 32 random bytes encoded as a 64-character lowercase hex string.
 * The secret is stored as plain varchar in OAuthApplication.secret and compared
 * literally via timing-safe compare (oAuthSafeStringCompare). It must NOT be
 * bcrypt-hashed — the storage type is 'varchar', not 'password'.
 *
 * This matches the pattern used by the bootstrap seeder where the secret is a
 * plain string that the satellite app sends as-is in its `client_secret` POST.
 *
 * @returns 64-character lowercase hex string (32 bytes of entropy)
 */
export function generateApplicationSecret(): string {
  return randomBytes(32).toString('hex');
}
