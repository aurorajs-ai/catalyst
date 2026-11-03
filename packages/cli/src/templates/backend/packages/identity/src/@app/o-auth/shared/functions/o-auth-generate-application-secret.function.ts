import { randomBytes } from 'node:crypto';

/**
 * Generates a cryptographically strong random secret for an OAuthApplication.
 *
 * Produces 32 random bytes encoded as a 64-character lowercase hex string.
 * This plaintext is passed to `OAuthCreateApplicationHandler.main()` which carries
 * `@ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' })` — the
 * password type handler bcrypt-hashes the plaintext before storing it in
 * `OAuthApplication.secret`.
 *
 * The plaintext is returned ONCE in the one-time credential bundle (BR-HUB-APP-003
 * reinforced: delivered exactly once, never re-readable from the stored hash).
 * The satellite app presents this plaintext as `client_secret` on its OAuth flows;
 * authentication verifies it with `bcrypt.compare(presentedPlaintext, storedHash)`.
 *
 * @returns 64-character lowercase hex string (32 bytes of entropy)
 */
export function generateApplicationSecret(): string {
  return randomBytes(32).toString('hex');
}
