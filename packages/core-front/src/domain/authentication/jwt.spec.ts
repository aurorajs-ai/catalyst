/**
 * Tests for the JWT payload decoding helpers (`isTokenExpired`, `getAccountId`, `getActorAccountId`).
 *
 * Security finding F6 (fresh-context review of add-account-impersonation, gate 12.2): JWT
 * segments are base64URL (RFC 4648 §5 — `-`/`_`, no padding), NOT base64. `atob()` throws on `-`
 * and `_`, so any real-world token whose payload happens to base64url-encode with those
 * characters was silently treated as "no actor claim" / "expired" by the OLD implementation —
 * the impersonation indicator could vanish while impersonation was still active. These tests
 * prove the fix decodes such tokens correctly.
 */
import { getAccountId, getActorAccountId, isTokenExpired } from './jwt';

/** Standalone base64url ENCODER for building test fixtures — independent of the DECODE fix. */
function base64UrlEncode(json: string): string {
  const std = btoa(json);
  return std.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function makeToken(payload: Record<string, unknown>): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(payload));
  return `${header}.${body}.fake-signature`;
}

function futureExp(): number {
  return Math.floor(Date.now() / 1000) + 3600;
}

function pastExp(): number {
  return Math.floor(Date.now() / 1000) - 3600;
}

/**
 * Filler value found (by search — see PR discussion) to force BOTH `+` and `/` into the
 * payload's STANDARD base64 encoding, i.e. BOTH `-` and `_` into its base64url form. Without
 * this filler, most short JSON payloads happen not to exercise the buggy code path at all,
 * which is exactly how the bug went unnoticed.
 */
const BASE64_SPECIAL_CHAR_FILLER = 'a>9v]enf>0I8?y%! ?';

describe('base64url JWT payload decoding', () => {
  describe('getAccountId', () => {
    it('reads the standard `sub` claim', () => {
      expect(
        getAccountId(makeToken({ sub: 'abc-123', exp: futureExp() })),
      ).toBe('abc-123');
    });

    it('does not fall back to the legacy `aci` claim', () => {
      expect(
        getAccountId(makeToken({ aci: 'abc-123', exp: futureExp() })),
      ).toBeNull();
    });

    it('returns null for a non-string `sub`, a malformed token and no token', () => {
      expect(getAccountId(makeToken({ sub: 42 }))).toBeNull();
      expect(getAccountId('not-a-jwt')).toBeNull();
      expect(getAccountId('')).toBeNull();
    });
  });

  describe('getActorAccountId', () => {
    it('decodes a payload whose base64url form contains "-" and "_" and yields the actor id (RED before the fix)', () => {
      const token = makeToken({
        sub: 'target-account-1',
        act: { sub: 'actor-account-1' },
        iss: 'aurora',
        iat: Math.floor(Date.now() / 1000),
        exp: futureExp(),
        pad: BASE64_SPECIAL_CHAR_FILLER,
      });

      // Sanity: this fixture actually exercises the buggy characters — otherwise the test
      // would pass for the wrong reason (no `-`/`_` ever reaching atob()).
      const payloadSegment = token.split('.')[1];
      expect(payloadSegment).toMatch(/[-_]/);

      expect(getActorAccountId(token)).toBe('actor-account-1');
    });

    it('does not read the legacy `act.aci` claim', () => {
      const token = makeToken({
        sub: 'target',
        act: { aci: 'actor' },
        exp: futureExp(),
      });
      expect(getActorAccountId(token)).toBeNull();
    });

    it('returns null for a normal token with no actor claim', () => {
      const token = makeToken({
        sub: 'account-1',
        iss: 'aurora',
        iat: Math.floor(Date.now() / 1000),
        exp: futureExp(),
      });
      expect(getActorAccountId(token)).toBeNull();
    });

    it('returns null (never throws) for a malformed token', () => {
      expect(() => getActorAccountId('not-a-jwt')).not.toThrow();
      expect(getActorAccountId('not-a-jwt')).toBeNull();
      expect(getActorAccountId('')).toBeNull();
    });
  });

  describe('isTokenExpired', () => {
    it('decodes a payload whose base64url form contains "-" and "_" and reads its exp claim correctly', () => {
      const token = makeToken({
        sub: 'target-account-1',
        act: { sub: 'actor-account-1' },
        iss: 'aurora',
        iat: Math.floor(Date.now() / 1000),
        exp: futureExp(),
        pad: BASE64_SPECIAL_CHAR_FILLER,
      });

      expect(token.split('.')[1]).toMatch(/[-_]/);
      // A future exp must read as NOT expired. Before the fix, atob() throws on `-`/`_`, the
      // catch block returns `true` (expired) unconditionally — a live token would misreport as
      // expired, which on the impersonation path falls through to the sign-out branch instead
      // of the rollback.
      expect(isTokenExpired(token)).toBe(false);
    });

    it('reports an actually expired token as expired', () => {
      const token = makeToken({
        sub: 'account-1',
        iss: 'aurora',
        iat: Math.floor(Date.now() / 1000) - 7200,
        exp: pastExp(),
      });
      expect(isTokenExpired(token)).toBe(true);
    });

    it('reports a malformed token as expired (never throws)', () => {
      expect(() => isTokenExpired('not-a-jwt')).not.toThrow();
      expect(isTokenExpired('not-a-jwt')).toBe(true);
      expect(isTokenExpired('')).toBe(true);
    });
  });
});
