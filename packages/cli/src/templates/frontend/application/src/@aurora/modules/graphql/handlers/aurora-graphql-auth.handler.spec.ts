import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { of, Subject } from 'rxjs';
import { AuthenticationService } from '../../authentication/shared/authentication.service';
import { TokenStore } from '../../authentication/shared/token-store.service';
import { auroraGraphqlAuthHandlerFactory } from './aurora-graphql-auth.handler';

// The unit-test builder runs vitest with isolate:false, so spec files share the module registry —
// spy on the shared toast instance (established convention in aurora-graphql-error.handler.spec.ts)
// rather than vi.mock(), which races against earlier real imports under isolate:false.
let toastInfo: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  toastInfo = vi.spyOn(toast, 'info').mockImplementation(() => undefined as never);
});

afterEach(() => {
  toastInfo.mockRestore();
});

/**
 * Stub-based setup for the NON-impersonation surface (`getAuthorizationHeader`, `tryRefresh`,
 * `handleUnauthorized`), where the credential stack plays no part. The impersonation-expiry tests
 * deliberately use the REAL `TokenStore` instead — see the note on that describe block.
 */
function setup(options: { refreshToken?: string } = {}) {
  const refreshToken = options.refreshToken ?? 'refresh-token-123';

  const signInUsingRefreshToken = vi.fn().mockReturnValue(of(true));
  const signOut = vi.fn().mockReturnValue(of(true));
  const stopImpersonation = vi.fn().mockReturnValue(of(true));
  const navigate = vi.fn().mockResolvedValue(true);

  const injector = Injector.create({
    providers: [
      {
        provide: TokenStore,
        useValue: {
          refreshToken: () => refreshToken,
          accessToken: () => 'access-token-123',
          isImpersonating: () => false,
          hasStashedSession: () => false,
        },
      },
      {
        provide: AuthenticationService,
        useValue: { signInUsingRefreshToken, signOut, stopImpersonation },
      },
      { provide: Router, useValue: { navigate } },
      { provide: TranslocoService, useValue: { translate: (key: string) => key } },
    ],
  });

  const handler = runInInjectionContext(injector, () => auroraGraphqlAuthHandlerFactory());

  return { handler, signInUsingRefreshToken, signOut, stopImpersonation, navigate };
}

describe('auroraGraphqlAuthHandlerFactory', () => {
  describe('getAuthorizationHeader', () => {
    it('returns a Basic header for client-authenticated operations', async () => {
      const { handler } = setup();
      expect(await handler.getAuthorizationHeader('oAuthCreateToken')).toMatch(/^Basic /);
      expect(await handler.getAuthorizationHeader('oAuthRevokeToken')).toMatch(/^Basic /);
    });

    it('returns null for user/Bearer operations', async () => {
      const { handler } = setup();
      expect(await handler.getAuthorizationHeader('iamPaginateUsers')).toBeNull();
      expect(await handler.getAuthorizationHeader(null)).toBeNull();
    });
  });

  describe('tryRefresh', () => {
    it('returns false without calling the service when no refresh token is present', async () => {
      const { handler, signInUsingRefreshToken } = setup({ refreshToken: '' });

      await expect(handler.tryRefresh()).resolves.toBe(false);
      expect(signInUsingRefreshToken).not.toHaveBeenCalled();
    });

    it('coalesces concurrent refreshes into a single in-flight call (single-flight)', async () => {
      const { handler, signInUsingRefreshToken } = setup();

      const results = await Promise.all([
        handler.tryRefresh(),
        handler.tryRefresh(),
        handler.tryRefresh(),
      ]);

      expect(signInUsingRefreshToken).toHaveBeenCalledTimes(1);
      expect(results).toEqual([true, true, true]);
    });

    it('starts a fresh refresh once the previous one has settled', async () => {
      const { handler, signInUsingRefreshToken } = setup();

      await handler.tryRefresh();
      await handler.tryRefresh();

      expect(signInUsingRefreshToken).toHaveBeenCalledTimes(2);
    });
  });

  describe('handleUnauthorized', () => {
    it('signs out and redirects to the sign-in route', async () => {
      const { handler, signOut, navigate } = setup();

      handler.handleUnauthorized();
      await Promise.resolve();

      expect(signOut).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith(['/auth/sign-in']);
    });

    it('coalesces concurrent callers into a single sign-out + redirect', () => {
      const signOut$ = new Subject<boolean>();
      const signOut = vi.fn().mockReturnValue(signOut$);
      const navigate = vi.fn().mockResolvedValue(true);
      const injector = Injector.create({
        providers: [
          { provide: TokenStore, useValue: { refreshToken: () => 'rt' } },
          { provide: AuthenticationService, useValue: { signOut } },
          { provide: Router, useValue: { navigate } },
        ],
      });
      const handler = runInInjectionContext(injector, () => auroraGraphqlAuthHandlerFactory());

      // Three concurrent failed operations all route to handleUnauthorized while one is in flight.
      handler.handleUnauthorized();
      handler.handleUnauthorized();
      handler.handleUnauthorized();

      // Only ONE signOut runs (no fan-out of revoke mutations); no navigation until it settles.
      expect(signOut).toHaveBeenCalledTimes(1);
      expect(navigate).not.toHaveBeenCalled();

      // Once it settles, exactly one navigation happens and the guard resets for a later session.
      signOut$.next(true);
      signOut$.complete();
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith(['/auth/sign-in']);
    });
  });

  /**
   * These tests wire the handler around the REAL `TokenStore` and an `AuthenticationService` stub
   * whose `stopImpersonation` / `signOut` perform the SAME state transitions production performs.
   *
   * That is load-bearing (finding C8): a stub whose `accessToken` is a CONSTANT and whose
   * `stopImpersonation` is a non-mutating `vi.fn()` cannot fail for the production reason. The real
   * rollback swaps the ACTIVE credential SYNCHRONOUSLY, so the second concurrent callback observes
   * a session that is no longer impersonated — which is exactly what the coalescing has to survive,
   * and exactly what a constant stub hides.
   */
  describe('handleImpersonationExpiry', () => {
    function makeJwt(payload: Record<string, unknown>): string {
      const exp = Math.floor(Date.now() / 1000) + 3600;
      return `${btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${btoa(
        JSON.stringify({ exp, ...payload }),
      )}.fake-signature`;
    }

    const OPERATOR_ACCESS = makeJwt({ aci: 'actor-1' });
    const impersonationAccess = (target: string): string =>
      makeJwt({ aci: target, act: { aci: 'actor-1' } });

    /** Builds a REAL, impersonated `TokenStore` — with or without an operator session stashed. */
    function realStore(options: { stash: boolean }): TokenStore {
      const store = new TokenStore();
      if (options.stash) {
        store.setCredentials({ accessToken: OPERATOR_ACCESS, refreshToken: 'operator-refresh' });
        store.beginImpersonation({ accessToken: impersonationAccess('target-1') });
      } else {
        store.setCredentials({ accessToken: impersonationAccess('target-1') });
      }
      return store;
    }

    function setupWithRealStore(options: { stash?: boolean } = {}) {
      const store = realStore({ stash: options.stash ?? true });

      // Production semantics: a synchronous, network-free credential swap (design D4).
      const stopImpersonation = vi.fn().mockImplementation(() => {
        store.endImpersonation();
        return of(true);
      });
      const signOut = vi.fn().mockImplementation(() => {
        store.clear();
        return of(true);
      });
      const navigate = vi.fn().mockResolvedValue(true);

      const injector = Injector.create({
        providers: [
          { provide: TokenStore, useValue: store },
          {
            provide: AuthenticationService,
            useValue: {
              signInUsingRefreshToken: vi.fn().mockReturnValue(of(true)),
              signOut,
              stopImpersonation,
            },
          },
          { provide: Router, useValue: { navigate } },
          { provide: TranslocoService, useValue: { translate: (key: string) => key } },
        ],
      });

      const handler = runInInjectionContext(injector, () => auroraGraphqlAuthHandlerFactory());
      return { handler, store, stopImpersonation, signOut, navigate };
    }

    beforeEach(() => localStorage.clear());
    afterEach(() => localStorage.clear());

    it('rolls back to the operator session and notifies, without signing out', () => {
      const { handler, store, stopImpersonation, signOut, navigate } = setupWithRealStore();

      handler.handleImpersonationExpiry();

      expect(stopImpersonation).toHaveBeenCalledTimes(1);
      expect(toastInfo).toHaveBeenCalledTimes(1);
      // The whole point of the branch: the OPERATOR keeps their own stacked session.
      expect(signOut).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalledWith(['/auth/sign-in']);
      expect(store.accessToken()).toBe(OPERATOR_ACCESS);
    });

    it('coalesces concurrent expiries of the SAME credential into one rollback and one notice, and never signs the operator out', () => {
      const { handler, store, stopImpersonation, signOut, navigate } = setupWithRealStore();

      // Three in-flight operations all fail with access expiry during the impersonated session.
      handler.handleImpersonationExpiry();
      handler.handleImpersonationExpiry();
      handler.handleImpersonationExpiry();

      expect(stopImpersonation).toHaveBeenCalledTimes(1);
      expect(toastInfo).toHaveBeenCalledTimes(1);

      // Non-tautological against the REAL store, and the assertions that matter: the first call
      // restores the operator's credential AND consumes the stash synchronously. A latch keyed on
      // `tokenStore.accessToken()` read here no longer matches for calls #2/#3 (they read the
      // OPERATOR's token), so they fall past the latch, find an empty stash, and take the
      // no-stash branch — signing the operator OUT of the session that was just restored.
      expect(signOut).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalledWith(['/auth/sign-in']);
      expect(store.accessToken()).toBe(OPERATOR_ACCESS);
      expect(store.authenticated()).toBe(true);
    });

    it('rolls back again for a LATER impersonation credential in the SAME handler', () => {
      // One handler instance, as in production (the factory runs once per injector): a boolean
      // latch that is never reset would swallow the second expiry entirely.
      const { handler, store, stopImpersonation } = setupWithRealStore();

      handler.handleImpersonationExpiry();
      expect(stopImpersonation).toHaveBeenCalledTimes(1);

      // A brand-new impersonation in the same tab, then its own expiry.
      store.beginImpersonation({ accessToken: impersonationAccess('target-2') });
      handler.handleImpersonationExpiry();

      expect(stopImpersonation).toHaveBeenCalledTimes(2);
      expect(toastInfo).toHaveBeenCalledTimes(2);
      expect(store.accessToken()).toBe(OPERATOR_ACCESS);
    });

    it('falls through to sign-out when there is no stashed session to restore', async () => {
      const { handler, stopImpersonation, signOut, navigate } = setupWithRealStore({
        stash: false,
      });

      handler.handleImpersonationExpiry();
      await Promise.resolve();

      // Rolling back with an empty stash is a dead end: `endImpersonation()` no-ops, the expired
      // token stays active, `isImpersonating()` stays true (the expired token still carries the
      // actor claim) and every later operation re-enters here — repeated notices, never a
      // recovery. With nothing to restore, this IS the end of the session.
      expect(stopImpersonation).not.toHaveBeenCalled();
      expect(toastInfo).not.toHaveBeenCalled();
      expect(signOut).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith(['/auth/sign-in']);
    });
  });
});
