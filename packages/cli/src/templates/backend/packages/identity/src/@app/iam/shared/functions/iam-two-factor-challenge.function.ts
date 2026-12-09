import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const VERIFIER_BYTES = 32;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BASE64URL = /^[A-Za-z0-9_-]+$/;

export function iamHashTwoFactorChallengeVerifier(verifier: string): string {
  return createHash('sha256').update(verifier).digest('hex');
}

/**
 * The sign-in challenge is `<userId>.<verifier>`: the id locates the row (no predicate on a
 * masked column) and only the digest of the verifier is stored. The id is not secret — the
 * client already proved the password.
 */
export function iamCreateTwoFactorChallenge(userId: string): { challenge: string; digest: string } {
  const verifier = randomBytes(VERIFIER_BYTES).toString('base64url');

  return {
    challenge: `${userId}.${verifier}`,
    digest: iamHashTwoFactorChallengeVerifier(verifier),
  };
}

/** `null` for anything that is not the shape above; a non-uuid id would otherwise reach Postgres as a cast error. */
export function iamParseTwoFactorChallenge(
  challenge: string,
): { userId: string; verifier: string } | null {
  const parts = challenge.split('.');
  if (parts.length !== 2) return null;

  const [userId, verifier] = parts;
  if (!UUID.test(userId) || !BASE64URL.test(verifier)) return null;

  return { userId, verifier };
}

export function iamTwoFactorChallengeMatches(
  verifier: string,
  storedDigest: string | null,
): boolean {
  if (!storedDigest) return false;

  const computed = Buffer.from(iamHashTwoFactorChallengeVerifier(verifier), 'utf8');
  const stored = Buffer.from(storedDigest, 'utf8');

  return computed.length === stored.length && timingSafeEqual(computed, stored);
}
