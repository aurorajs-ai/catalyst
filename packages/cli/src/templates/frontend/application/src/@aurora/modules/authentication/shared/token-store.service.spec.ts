/**
 * Tests for TokenStore's credential-stacking surface (design D8 / `authentication` delta spec):
 * `beginImpersonation`, `endImpersonation`, `isImpersonating`, and the `clear()` extension to wipe
 * BOTH slots. Every scenario below is lifted directly from
 * `openspec/changes/add-account-impersonation/specs/authentication/spec.md`.
 */
import '@angular/compiler';
import { CREDENTIALS_KEY } from './authentication';
import type { OAuthTokens } from './authentication.types';
import { TokenStore } from './token-store.service';

/** localStorage key for the stashed original session (mirrors CREDENTIALS_KEY's encoding). */
const ORIGIN_CREDENTIALS_KEY = 'originCredentials';

/** Builds a syntactically valid JWT (header.payload.signature) carrying the given claims. */
function makeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.fake-signature`;
}

function futureExp(): number {
  return Math.floor(Date.now() / 1000) + 3600;
}

/** A normal (non-impersonation) access token: no `act` claim. */
function normalToken(aci = 'account-1'): string {
  return makeJwt({ sub: aci, iss: 'aurora', iat: Math.floor(Date.now() / 1000), exp: futureExp() });
}

/** An impersonation access token: carries `act.sub` for the real actor. */
function impersonationToken(targetAci: string, actorAci: string): string {
  return makeJwt({
    sub: targetAci,
    act: { sub: actorAci },
    iss: 'aurora',
    iat: Math.floor(Date.now() / 1000),
    exp: futureExp(),
  });
}

/** A normal session credential: access + refresh token, the shape the token endpoint returns. */
function credentials(accessToken: string, refreshToken = 'refresh'): OAuthTokens {
  return { accessToken, refreshToken };
}

/**
 * An impersonation credential as PRODUCTION creates it: access token only, no refresh token
 * (design D4 — the impersonation grant issues a short-lived, non-renewable credential). Load
 * bearing for these tests: a fixture that invented a refresh token here would hide every bug that
 * only appears when `refreshToken()` is `''` while impersonating.
 */
function impersonationCredentials(accessToken: string): OAuthTokens {
  return { accessToken };
}

describe('TokenStore — credential stacking', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('beginImpersonation', () => {
    it('stashes the currently active credentials, installs the impersonation credentials as active, and reports success', () => {
      const store = new TokenStore();
      const original = credentials(normalToken('actor-1'), 'original-refresh');
      store.setCredentials(original);

      const impersonated = impersonationCredentials(impersonationToken('target-1', 'actor-1'));
      const started = store.beginImpersonation(impersonated);

      expect(started).toBe(true);
      expect(store.accessToken()).toBe(impersonated.accessToken);
      expect(localStorage.getItem(ORIGIN_CREDENTIALS_KEY)).toBe(btoa(JSON.stringify(original)));
      // The active impersonation credential carries NO refresh token — this is the state every
      // consumer of `refreshToken()` must tolerate while impersonating.
      expect(store.refreshToken()).toBe('');
    });

    it('refuses to nest: a second beginImpersonation leaves both slots untouched AND reports refusal', () => {
      const store = new TokenStore();
      const original = credentials(normalToken('actor-1'), 'original-refresh');
      store.setCredentials(original);

      const firstImpersonation = impersonationCredentials(
        impersonationToken('target-1', 'actor-1'),
      );
      const firstStarted = store.beginImpersonation(firstImpersonation);

      const secondImpersonation = impersonationCredentials(
        impersonationToken('target-2', 'actor-1'),
      );
      const secondStarted = store.beginImpersonation(secondImpersonation);

      expect(firstStarted).toBe(true);
      // Load-bearing (security finding F7): the caller MUST be able to tell the second attempt
      // was refused, not silently treated as a successful swap.
      expect(secondStarted).toBe(false);
      // Active credentials are still the FIRST impersonation, not the second.
      expect(store.accessToken()).toBe(firstImpersonation.accessToken);
      // The origin slot still holds the ORIGINAL operator credentials, untouched.
      expect(localStorage.getItem(ORIGIN_CREDENTIALS_KEY)).toBe(btoa(JSON.stringify(original)));
    });
  });

  describe('endImpersonation', () => {
    it('restores the stashed credentials as active and empties the origin slot', () => {
      const store = new TokenStore();
      const original = credentials(normalToken('actor-1'), 'original-refresh');
      store.setCredentials(original);
      store.beginImpersonation(impersonationCredentials(impersonationToken('target-1', 'actor-1')));

      store.endImpersonation();

      expect(store.accessToken()).toBe(original.accessToken);
      expect(store.refreshToken()).toBe(original.refreshToken);
      expect(localStorage.getItem(ORIGIN_CREDENTIALS_KEY)).toBeNull();
    });

    it('is a no-op when no stash exists — does not throw and leaves the active session unchanged', () => {
      const store = new TokenStore();
      const original = credentials(normalToken('actor-1'), 'original-refresh');
      store.setCredentials(original);

      expect(() => store.endImpersonation()).not.toThrow();
      expect(store.accessToken()).toBe(original.accessToken);
    });
  });

  describe('clear()', () => {
    it('empties BOTH the active and origin slots', () => {
      const store = new TokenStore();
      store.setCredentials(credentials(normalToken('actor-1')));
      store.beginImpersonation(impersonationCredentials(impersonationToken('target-1', 'actor-1')));

      store.clear();

      expect(localStorage.getItem(CREDENTIALS_KEY)).toBeNull();
      expect(localStorage.getItem(ORIGIN_CREDENTIALS_KEY)).toBeNull();
      expect(store.accessToken()).toBe('');
      expect(store.authenticated()).toBe(false);

      // A subsequent endImpersonation must be harmless — the stash is genuinely gone.
      expect(() => store.endImpersonation()).not.toThrow();
    });
  });

  describe('hasStashedSession', () => {
    it('reports whether the origin slot holds a session to roll back to', () => {
      const store = new TokenStore();
      store.setCredentials(credentials(normalToken('actor-1'), 'original-refresh'));

      expect(store.hasStashedSession()).toBe(false);

      store.beginImpersonation(impersonationCredentials(impersonationToken('target-1', 'actor-1')));
      expect(store.hasStashedSession()).toBe(true);

      store.endImpersonation();
      expect(store.hasStashedSession()).toBe(false);
    });

    it('is false after clear(), so a caller can tell there is nothing left to restore', () => {
      const store = new TokenStore();
      store.setCredentials(credentials(normalToken('actor-1'), 'original-refresh'));
      store.beginImpersonation(impersonationCredentials(impersonationToken('target-1', 'actor-1')));

      store.clear();

      expect(store.hasStashedSession()).toBe(false);
    });
  });

  describe('isImpersonating', () => {
    it('is true when the ACTIVE token carries an actor claim', () => {
      const store = new TokenStore();
      store.setCredentials(credentials(normalToken('actor-1')));
      store.beginImpersonation(impersonationCredentials(impersonationToken('target-1', 'actor-1')));

      expect(store.isImpersonating()).toBe(true);
    });

    it('is false when the active token carries no actor claim, regardless of what the stash contains', () => {
      const store = new TokenStore();
      store.setCredentials(credentials(normalToken('actor-1')));

      expect(store.isImpersonating()).toBe(false);
    });

    // Non-tautological guard: proves the signal reads the TOKEN, not the presence of the stash.
    // A stale/hand-edited stash with no matching active impersonation token must NOT flip it true.
    it('ignores a stale stash: false even when the origin slot is (artificially) occupied', () => {
      const store = new TokenStore();
      const original = credentials(normalToken('actor-1'));
      store.setCredentials(original);

      // Hand-edit localStorage to simulate a stale stash without an active impersonation token.
      localStorage.setItem(ORIGIN_CREDENTIALS_KEY, btoa(JSON.stringify(original)));
      const staleStore = new TokenStore();

      expect(staleStore.isImpersonating()).toBe(false);
    });
  });

  describe('a stacked session survives re-construction from localStorage', () => {
    it('reloads the impersonation access token and the origin stash after a fresh construction', () => {
      const store = new TokenStore();
      const original = credentials(normalToken('actor-1'), 'original-refresh');
      store.setCredentials(original);
      const impersonated = impersonationCredentials(impersonationToken('target-1', 'actor-1'));
      store.beginImpersonation(impersonated);

      // Simulate a page reload: a brand-new TokenStore instance hydrates from localStorage.
      const reloaded = new TokenStore();

      expect(reloaded.accessToken()).toBe(impersonated.accessToken);
      expect(reloaded.isImpersonating()).toBe(true);
      // The stash must still be recoverable — endImpersonation on the reloaded instance restores it.
      reloaded.endImpersonation();
      expect(reloaded.accessToken()).toBe(original.accessToken);
    });
  });

  /**
   * `identityGeneration` (design.md Decision 3): a monotonic counter over the `(account, actor)`
   * tuple derived from the ACTIVE access token — NOT over which method was called. Task 1.1: a
   * refresh rotation that keeps the tuple unchanged must NOT advance it, while sign-in,
   * `beginImpersonation`, `endImpersonation` and `clear` each DO, because each of those changes the
   * tuple. Reproduces the worked table in design.md Decision 3 verbatim.
   */
  describe('identityGeneration', () => {
    it('advances on sign-in, beginImpersonation, endImpersonation and clear, but NOT on a refresh rotation that keeps the same account and actor', () => {
      const store = new TokenStore();

      // sign-in: (op, -) -> generation 1
      store.setCredentials(credentials(normalToken('actor-1'), 'original-refresh'));
      const afterSignIn = store.identityGeneration();
      expect(afterSignIn).toBe(1);

      // begin impersonation: (op, target) -> generation 2. Fixture rule: NO refreshToken field —
      // production never issues one for the impersonation credential.
      store.beginImpersonation(impersonationCredentials(impersonationToken('target-1', 'actor-1')));
      const afterBegin = store.identityGeneration();
      expect(afterBegin).toBeGreaterThan(afterSignIn);

      // refresh rotation: a NEW impersonation access token, SAME account (target-1) and SAME actor
      // (actor-1) as the one it replaces -> generation UNCHANGED. This is a direct setCredentials
      // call, exactly how a transparent refresh installs the rotated credential.
      store.setCredentials(impersonationCredentials(impersonationToken('target-1', 'actor-1')));
      expect(store.identityGeneration()).toBe(afterBegin);

      // end impersonation: (op, -) -> generation advances again
      store.endImpersonation();
      const afterEnd = store.identityGeneration();
      expect(afterEnd).toBeGreaterThan(afterBegin);

      // clear: identity tuple collapses to empty -> generation advances again
      store.clear();
      expect(store.identityGeneration()).toBeGreaterThan(afterEnd);
    });

    /**
     * Task 1.2: two successive impersonations of the SAME target must carry DIFFERENT generations,
     * so a stamp recorded during the first is not mistaken as belonging to the second, even though
     * the (account, actor) tuple is IDENTICAL in both impersonation windows — the sequence
     * sign-in / begin / end / begin must yield 1 / 2 / 3 / 4, per design.md Decision 3.
     */
    it('gives two successive impersonations of the SAME target different generations', () => {
      const store = new TokenStore();

      store.setCredentials(credentials(normalToken('actor-1'), 'original-refresh'));
      expect(store.identityGeneration()).toBe(1);

      store.beginImpersonation(impersonationCredentials(impersonationToken('target-1', 'actor-1')));
      const firstImpersonationGeneration = store.identityGeneration();
      expect(firstImpersonationGeneration).toBe(2);

      store.endImpersonation();
      expect(store.identityGeneration()).toBe(3);

      store.beginImpersonation(impersonationCredentials(impersonationToken('target-1', 'actor-1')));
      const secondImpersonationGeneration = store.identityGeneration();
      expect(secondImpersonationGeneration).toBe(4);

      // Load-bearing: same target, same actor, IDENTICAL (account, actor) tuple in both windows —
      // yet the generations must differ, so a stamp from the first is not accepted as belonging to
      // the second.
      expect(secondImpersonationGeneration).not.toBe(firstImpersonationGeneration);
    });
  });
});

describe('TokenStore — syncFromStorage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('adopts the credentials a sibling tab wrote and leaves the origin slot alone', () => {
    const store = new TokenStore();
    const operator = credentials(normalToken(), 'r1');
    store.setCredentials(operator);
    store.beginImpersonation({ accessToken: impersonationToken('target-1', 'account-1') });
    const rotated = credentials(normalToken('account-1'), 'r2');
    localStorage.setItem(CREDENTIALS_KEY, btoa(JSON.stringify(rotated)));

    expect(store.syncFromStorage()).toEqual(rotated);

    expect(store.refreshToken()).toBe('r2');
    expect(store.hasStashedSession()).toBe(true);
  });

  it('reflects a session cleared by another tab', () => {
    const store = new TokenStore();
    store.setCredentials(credentials(normalToken(), 'r1'));
    localStorage.removeItem(CREDENTIALS_KEY);

    expect(store.syncFromStorage()).toBeNull();
    expect(store.authenticated()).toBe(false);
  });
});
