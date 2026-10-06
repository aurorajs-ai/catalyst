/**
 * Tests for `AuthenticationAuroraAdapterService.impersonate` / `.stopImpersonation` (design D8,
 * `frontend-account-impersonation` delta spec). Focus:
 *   - `impersonate(accountId)` runs the mutation, stacks the credential via `TokenStore`, and
 *     delegates the landing to `LandingResolverService.apply(null)` — which owns re-materializing
 *     the session-scoped state (`CurrentAccountService.load()`) itself.
 *   - `stopImpersonation()` revokes the impersonation access token (RFC 7009, best-effort), then
 *     unwinds the stack and delegates the same way.
 *   - A failed mutation leaves the operator's session completely untouched.
 */
import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpErrorResponse, type HttpParams } from '@angular/common/http';
import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { CREDENTIALS_KEY, ORIGIN_CREDENTIALS_KEY } from '../authentication';
import { CurrentAccountService } from '../current-account.service';
import { LandingResolverService } from '../landing-resolver.service';
import { SessionRecoveryCoordinatorService } from '../session-recovery-coordinator.service';
import { TokenStore } from '../token-store.service';
import { AuthenticationAuroraAdapterService } from './authentication-aurora-adapter.service';

// The unit-test builder runs vitest with isolate:false, so spec files share the module
// registry — spy on the shared toast instance (per the established convention in
// aurora-graphql-error.handler.spec.ts) rather than vi.mock(), which races against earlier
// real imports of the handler under isolate:false.
let toastError: ReturnType<typeof vi.spyOn>;
let toastInfo: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  // jsdom has no Web Locks API; the refresh grant requires it (a single tab needs no queueing).
  Object.defineProperty(navigator, 'locks', {
    value: { request: (_name: string, callback: () => unknown) => callback() },
    configurable: true,
  });
  toastError = vi.spyOn(toast, 'error').mockImplementation(() => undefined as never);
  toastInfo = vi.spyOn(toast, 'info').mockImplementation(() => undefined as never);
});

afterEach(() => {
  delete (navigator as { locks?: unknown }).locks;
  toastError.mockRestore();
  toastInfo.mockRestore();
});

function makeInjector(deps: {
  mutate: ReturnType<typeof vi.fn>;
  beginImpersonation: ReturnType<typeof vi.fn>;
  endImpersonation: ReturnType<typeof vi.fn>;
  load: ReturnType<typeof vi.fn>;
  navigate: ReturnType<typeof vi.fn>;
  apply?: ReturnType<typeof vi.fn>;
}): Injector {
  return Injector.create({
    providers: [
      { provide: Apollo, useValue: { mutate: deps.mutate } },
      { provide: HttpClient, useValue: { post: vi.fn() } },
      { provide: Router, useValue: { navigate: deps.navigate } },
      {
        provide: TokenStore,
        useValue: {
          authenticated: () => true,
          accessToken: () => 'access',
          refreshToken: () => 'refresh',
          beginImpersonation: deps.beginImpersonation,
          endImpersonation: deps.endImpersonation,
        },
      },
      { provide: CurrentAccountService, useValue: { load: deps.load } },
      { provide: LandingResolverService, useValue: { apply: deps.apply ?? vi.fn() } },
      { provide: TranslocoService, useValue: { translate: (key: string) => key } },
      { provide: DOCUMENT, useValue: document },
      SessionRecoveryCoordinatorService,
    ],
  });
}

function makeService(injector: Injector): AuthenticationAuroraAdapterService {
  return runInInjectionContext(injector, () => new AuthenticationAuroraAdapterService());
}

describe('AuthenticationAuroraAdapterService — impersonate', () => {
  it('runs the mutation, stacks the credential via the token store, and delegates the landing to the resolver — no explicit redirect', async () => {
    const mutate = vi.fn().mockReturnValue(
      of({
        data: {
          oAuthCreateImpersonateToken: {
            accessToken: 'impersonation-access-token',
            tokenType: 'Bearer',
            expiresIn: 900,
          },
        },
      }),
    );
    const beginImpersonation = vi.fn().mockReturnValue(true);
    const endImpersonation = vi.fn();
    const load = vi.fn();
    const apply = vi.fn();
    const navigate = vi.fn();
    const injector = makeInjector({
      mutate,
      beginImpersonation,
      endImpersonation,
      load,
      navigate,
      apply,
    });
    const service = makeService(injector);

    const result = await firstValueFrom(service.impersonate('target-account-id'));

    expect(result).toBe(true);
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { payload: { targetAccountId: 'target-account-id' } },
      }),
    );
    // Exact shape, not objectContaining: the stacked credential is access-token-only (design D4).
    // A stray refreshToken here would be a fiction the rest of the session then relies on.
    expect(beginImpersonation).toHaveBeenCalledWith({ accessToken: 'impersonation-access-token' });
    // The landing resolver — not a hardcoded navigate(['/']) — decides where the operator lands;
    // no explicit redirect exists for an impersonation transition (design.md Decision 1).
    expect(apply).toHaveBeenCalledWith(null);
    // The resolver OWNS the re-arm (it calls `load()` itself, inside `apply()`) — the adapter
    // must NOT also call `load()` directly, or a second, uncoordinated `load()` could race the
    // resolver's own re-arm.
    expect(load).not.toHaveBeenCalled();
  });

  it('does NOT re-materialize, resolve the landing, or navigate, and reports failure, when the token-store swap is refused (security finding F7 — a stale stash must never look like a successful switch)', async () => {
    const mutate = vi.fn().mockReturnValue(
      of({
        data: {
          oAuthCreateImpersonateToken: {
            accessToken: 'impersonation-access-token',
            tokenType: 'Bearer',
            expiresIn: 900,
          },
        },
      }),
    );
    // The mutation SUCCEEDS, but the local swap is refused — e.g. a stale stash from a crashed
    // tab or a second concurrent impersonation attempt.
    const beginImpersonation = vi.fn().mockReturnValue(false);
    const endImpersonation = vi.fn();
    const load = vi.fn();
    const apply = vi.fn();
    const navigate = vi.fn();
    const injector = makeInjector({
      mutate,
      beginImpersonation,
      endImpersonation,
      load,
      navigate,
      apply,
    });
    const service = makeService(injector);

    const result = await firstValueFrom(service.impersonate('target-account-id'));

    // The caller MUST be told the switch did not actually happen.
    expect(result).toBe(false);
    // Non-tautological: if the implementation re-materialized/resolved the landing regardless of
    // the refusal, these assertions fail — the exact bug F7 describes (silent false success).
    expect(load).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    // This refusal never touches the GraphQL error link (the mutation itself succeeded), so
    // nothing else would tell the operator — the adapter must report it itself.
    expect(toastError).toHaveBeenCalledOnce();
  });

  it('leaves the operator session untouched when the mutation fails', async () => {
    const mutate = vi.fn().mockReturnValue(throwError(() => new Error('forbidden')));
    const beginImpersonation = vi.fn();
    const endImpersonation = vi.fn();
    const load = vi.fn();
    const apply = vi.fn();
    const navigate = vi.fn();
    const injector = makeInjector({
      mutate,
      beginImpersonation,
      endImpersonation,
      load,
      navigate,
      apply,
    });
    const service = makeService(injector);

    const result = await firstValueFrom(service.impersonate('target-account-id'));

    expect(result).toBe(false);
    // Non-tautological: if the implementation stacked the credential regardless of the error,
    // this assertion fails.
    expect(beginImpersonation).not.toHaveBeenCalled();
    expect(load).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('leaves the operator session untouched when the mutation resolves with no data', async () => {
    const mutate = vi.fn().mockReturnValue(of({ data: null }));
    const beginImpersonation = vi.fn();
    const endImpersonation = vi.fn();
    const load = vi.fn();
    const navigate = vi.fn();
    const injector = makeInjector({ mutate, beginImpersonation, endImpersonation, load, navigate });
    const service = makeService(injector);

    const result = await firstValueFrom(service.impersonate('target-account-id'));

    expect(result).toBe(false);
    expect(beginImpersonation).not.toHaveBeenCalled();
  });
});

/**
 * These use the REAL `TokenStore` (see `makeServiceWithStore` below) so the "nothing to unwind"
 * case is the state production actually reaches, not a stub's constant. `stopImpersonation()` MUST
 * report whether it really unwound (finding C10) — a caller that always hears `true` announces a
 * success that did not happen.
 */
describe('AuthenticationAuroraAdapterService — stopImpersonation', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('revokes the impersonation access token as an access token, unwinds the stack and delegates the landing to the resolver — no explicit redirect', async () => {
    const store = new TokenStore();
    const operator = { accessToken: normalToken(), refreshToken: 'operator-refresh' };
    store.setCredentials(operator);
    const impersonation = impersonationToken();
    store.beginImpersonation({ accessToken: impersonation });
    const { service, post, navigate, load, apply } = makeServiceWithStore(
      store,
      vi.fn().mockReturnValue(of({})),
    );

    const result = await firstValueFrom(service.stopImpersonation());

    expect(result).toBe(true);
    expect(store.accessToken()).toBe(operator.accessToken);
    expect(store.isImpersonating()).toBe(false);
    // The landing resolver — not a hardcoded navigate(['/']) — decides where the operator lands.
    expect(apply).toHaveBeenCalledWith(null);
    expect(navigate).not.toHaveBeenCalled();
    // The resolver re-arms via its OWN `load()` call inside `apply()` — the adapter must not
    // also call `load()` directly.
    expect(load).not.toHaveBeenCalled();
    // The impersonation token has no refresh token, so it is revoked AS an access token (RFC 7009);
    // the operator's own refresh token must stay valid.
    expect(formsPosted(post)).toEqual([
      { token: impersonation, token_type_hint: 'access_token', client_id: 'aurora' },
    ]);
  });

  it('still restores the operator session when the revocation request fails', async () => {
    const store = new TokenStore();
    const operator = { accessToken: normalToken(), refreshToken: 'operator-refresh' };
    store.setCredentials(operator);
    store.beginImpersonation({ accessToken: impersonationToken() });
    const { service } = makeServiceWithStore(
      store,
      vi.fn().mockReturnValue(throwError(() => new Error('network down'))),
    );

    const result = await firstValueFrom(service.stopImpersonation());

    expect(result).toBe(true);
    expect(store.accessToken()).toBe(operator.accessToken);
  });

  it('reports FALSE and changes nothing when there is no stashed session to restore', async () => {
    const store = new TokenStore();
    // A live impersonation credential with nothing behind it (another tab signed out, or the
    // stash entry was removed by hand).
    const impersonation = { accessToken: impersonationToken() };
    store.setCredentials(impersonation);
    const { service, navigate, load, apply } = makeServiceWithStore(store);

    const result = await firstValueFrom(service.stopImpersonation());

    // Non-tautological: `endImpersonation()` is a silent no-op with an empty stash, so returning
    // `true` here makes every caller announce a rollback that never happened — the active
    // credential is still the impersonation token and the indicator is still visible.
    expect(result).toBe(false);
    expect(store.accessToken()).toBe(impersonation.accessToken);
    expect(store.isImpersonating()).toBe(true);
    expect(load).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("reports FALSE and never revokes the operator's OWN token when a stale stash sits behind a non-impersonation active token", async () => {
    const store = new TokenStore();
    store.setCredentials({ accessToken: normalToken('stale-op'), refreshToken: 'stale-refresh' });
    store.beginImpersonation({ accessToken: impersonationToken() });
    // The impersonation credential is replaced by the operator's own live token (e.g. a sibling
    // tab signed in again) while the old stash stays in its slot.
    const own = { accessToken: normalToken('operator-now'), refreshToken: 'own-refresh' };
    store.setCredentials(own);
    const { service, post, apply } = makeServiceWithStore(store);

    const result = await firstValueFrom(service.stopImpersonation());

    // Non-tautological: without the `isImpersonating()` guard the active token is revoked as an
    // "impersonation token" — the operator kills their own session — and the stale stash is
    // restored over their live credentials.
    expect(result).toBe(false);
    expect(post).not.toHaveBeenCalled();
    expect(store.accessToken()).toBe(own.accessToken);
    expect(apply).not.toHaveBeenCalled();
  });
});

/**
 * `check()` is what every route guard calls (`authenticationLocalGuard` → `check()` → authorization
 * request when false). These tests use the REAL `TokenStore` on purpose: a stub that
 * answers `refreshToken: () => 'refresh'` invents a shape production never creates for an
 * impersonation credential (access-token-only, design D4) and would hide the whole class of bugs
 * where `check()` treats a missing refresh token as "no session".
 */
function makeJwt(payload: Record<string, unknown>): string {
  return `${btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${btoa(JSON.stringify(payload))}.fake-signature`;
}

function normalToken(aci = 'actor-1', expOffsetSeconds = 3600): string {
  return makeJwt({ sub: aci, exp: Math.floor(Date.now() / 1000) + expOffsetSeconds });
}

function impersonationToken(expOffsetSeconds = 900): string {
  return makeJwt({
    sub: 'target-1',
    act: { sub: 'actor-1' },
    exp: Math.floor(Date.now() / 1000) + expOffsetSeconds,
  });
}

/** The form fields of every request the fake `HttpClient.post` received. */
function formsPosted(post: ReturnType<typeof vi.fn>): Array<Record<string, string>> {
  return post.mock.calls.map(([, body]) =>
    Object.fromEntries(new URLSearchParams((body as HttpParams).toString())),
  );
}

/** Wires the service around a REAL `TokenStore`, so the credential stack behaves as in production. */
function makeServiceWithStore(
  store: TokenStore,
  post: ReturnType<typeof vi.fn> = vi.fn(),
): {
  service: AuthenticationAuroraAdapterService;
  post: ReturnType<typeof vi.fn>;
  navigate: ReturnType<typeof vi.fn>;
  load: ReturnType<typeof vi.fn>;
  apply: ReturnType<typeof vi.fn>;
} {
  const navigate = vi.fn();
  const load = vi.fn();
  const apply = vi.fn();
  const injector = Injector.create({
    providers: [
      { provide: HttpClient, useValue: { post } },
      // The adapter still injects Apollo for the impersonation mutation.
      { provide: Apollo, useValue: { mutate: vi.fn() } },
      { provide: Router, useValue: { navigate } },
      { provide: TokenStore, useValue: store },
      { provide: CurrentAccountService, useValue: { load } },
      { provide: LandingResolverService, useValue: { apply } },
      { provide: TranslocoService, useValue: { translate: (key: string) => key } },
      { provide: DOCUMENT, useValue: document },
      SessionRecoveryCoordinatorService,
    ],
  });

  return { service: makeService(injector), post, navigate, load, apply };
}

describe('AuthenticationAuroraAdapterService — check() during an impersonated session', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it('keeps an impersonated session authenticated and its stash intact, even though the impersonation credential has no refresh token', async () => {
    const store = new TokenStore();
    const operator = { accessToken: normalToken(), refreshToken: 'operator-refresh' };
    store.setCredentials(operator);
    // Exactly what `impersonate()` stacks in production: access token only, no refresh token.
    store.beginImpersonation({ accessToken: impersonationToken() });
    const { service } = makeServiceWithStore(store);

    const authenticated = await firstValueFrom(service.check());

    // Non-tautological: with the "no refresh token ⇒ no session" rule applied to impersonated
    // sessions, this is `false` AND the assertions below fail — the guard would bounce the
    // operator to /auth/sign-in on the very first navigation after starting an impersonation.
    expect(authenticated).toBe(true);
    expect(store.isImpersonating()).toBe(true);
    // The stash is the ONLY way back to the operator's own session: it must survive `check()`.
    expect(localStorage.getItem(ORIGIN_CREDENTIALS_KEY)).toBe(btoa(JSON.stringify(operator)));
  });

  it('rolls the operator back into their own session — never signs them out — when the impersonation credential has expired', async () => {
    const store = new TokenStore();
    const operator = { accessToken: normalToken(), refreshToken: 'operator-refresh' };
    store.setCredentials(operator);
    store.beginImpersonation({ accessToken: impersonationToken(-60) });
    const { service, load, navigate } = makeServiceWithStore(store);

    const authenticated = await firstValueFrom(service.check());

    // The operator stays authenticated AS THEMSELVES; an expired impersonation credential must
    // never strand them at the sign-in screen with a live stash in localStorage.
    expect(authenticated).toBe(true);
    expect(store.accessToken()).toBe(operator.accessToken);
    expect(store.isImpersonating()).toBe(false);
    expect(localStorage.getItem(ORIGIN_CREDENTIALS_KEY)).toBeNull();
    expect(toastInfo).toHaveBeenCalledOnce();
    // Session-scoped state MUST be re-materialized on this path too (C9). Without it the
    // credential is the operator's while `CurrentAccountService` still holds the TARGET's
    // displayName/email/permissions and the header badge is gone (`isImpersonating()` is now
    // false): the operator browses with the target's identity rendered in the shell and a sidebar
    // filtered by the target's permission set, with no warning, until a full reload.
    expect(load).toHaveBeenCalledTimes(1);
    // …but NOT the redirect: `check()` runs inside a route guard, and navigating here would cancel
    // the navigation the guard is resolving. The delta spec requires that navigation to proceed.
    expect(navigate).not.toHaveBeenCalled();
  });

  it('still clears and reports false for a NON-impersonated session with no refresh token', async () => {
    const store = new TokenStore();
    store.setCredentials({ accessToken: normalToken() });
    const { service } = makeServiceWithStore(store);

    const authenticated = await firstValueFrom(service.check());

    // The relaxation is scoped to impersonation: a normal session without a refresh token is
    // unrecoverable and must still be cleared.
    expect(authenticated).toBe(false);
    expect(store.authenticated()).toBe(false);
  });

  /**
   * Task 5.1: check() DELEGATES rather than decides. With an expired access token and a refresh
   * token present, the recovery runs through the coordinator's shared flight — the adapter itself
   * issues no grant. Non-tautological: `signInUsingRefreshToken()` no longer exists on the class at
   * all (removed in task 2.6), so the ONLY way this can succeed is via the coordinator's own
   * `apollo.post()` call — asserting it fires exactly once, through the SAME `Apollo` instance
   * the adapter itself was given, proves the recovery is not decided locally.
   */
  it('delegates an expired-access/refresh-present recovery to the coordinator, issuing exactly one grant', async () => {
    const store = new TokenStore();
    store.setCredentials({
      accessToken: normalToken('actor-1', -60),
      refreshToken: 'operator-refresh',
    });
    const ROTATED = `${btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${btoa(
      JSON.stringify({ sub: 'actor-1', jti: 'rotated', exp: Math.floor(Date.now() / 1000) + 3600 }),
    )}.fake-signature`;
    const post = vi.fn().mockReturnValue(
      of({
        access_token: ROTATED,
        refresh_token: 'operator-refresh-2',
        token_type: 'Bearer',
        expires_in: 900,
      }),
    );
    const { service } = makeServiceWithStore(store, post);

    const authenticated = await firstValueFrom(service.check());

    expect(authenticated).toBe(true);
    expect(post).toHaveBeenCalledTimes(1);
    expect(store.accessToken()).toBe(ROTATED);
  });

  /**
   * Task 5.2: a terminal outcome on the GUARD path emits `false` and performs NO navigation,
   * because `check()` runs inside `canActivate` and navigating would cancel the navigation the
   * guard is resolving — the ROUTER (not `check()`) must be the one that redirects.
   */
  it('performs no navigation when the guard path resolves to a terminal sign-out', async () => {
    const store = new TokenStore();
    // No refresh token at all: an immediate, unrecoverable terminal outcome.
    store.setCredentials({ accessToken: normalToken('actor-1', -60) });
    const { service, navigate } = makeServiceWithStore(store);

    const authenticated = await firstValueFrom(service.check());

    expect(authenticated).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
});

/**
 * `signOut()` must revoke server-side (RFC 7009) whatever refresh token the session actually owns.
 * During an impersonated session the ACTIVE credential has none (design D4) and the operator's real
 * refresh token is reachable only through the stash — which `clear()` then deletes. These tests use
 * the REAL `TokenStore` so that asymmetry is visible.
 */
describe('AuthenticationAuroraAdapterService — signOut() during an impersonated session', () => {
  function revokeOk(): ReturnType<typeof vi.fn> {
    return vi.fn().mockReturnValue(of({}));
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("revokes the OPERATOR's refresh token, not the impersonation credential's missing one", async () => {
    const store = new TokenStore();
    store.setCredentials({ accessToken: normalToken(), refreshToken: 'operator-refresh' });
    const impersonation = impersonationToken();
    store.beginImpersonation({ accessToken: impersonation });
    const post = revokeOk();
    const { service } = makeServiceWithStore(store, post);

    const result = await firstValueFrom(service.signOut());

    expect(result).toBe(true);
    // Non-tautological: reading `refreshToken()` off the ACTIVE (impersonation) credential yields
    // '', which either skips the revocation entirely or sends an empty token — the operator would
    // believe they revoked a session that stays valid server-side until it expires.
    expect(formsPosted(post)).toContainEqual({ token: 'operator-refresh', client_id: 'aurora' });
    // The impersonation access token has no refresh token: it is revoked as an access token too.
    expect(formsPosted(post)).toContainEqual({
      token: impersonation,
      token_type_hint: 'access_token',
      client_id: 'aurora',
    });
    expect(post).toHaveBeenCalledTimes(2);
    // Signing out is still a full sign-out: no session left behind in either slot.
    expect(store.authenticated()).toBe(false);
    expect(localStorage.getItem(CREDENTIALS_KEY)).toBeNull();
    expect(localStorage.getItem(ORIGIN_CREDENTIALS_KEY)).toBeNull();
  });

  it('revokes only the impersonation access token when the impersonated session has no stash', async () => {
    const store = new TokenStore();
    // No stash: the operator's session is gone (another tab signed out, or a hand-edited entry).
    const impersonation = impersonationToken();
    store.setCredentials({ accessToken: impersonation });
    const post = revokeOk();
    const { service } = makeServiceWithStore(store, post);

    const result = await firstValueFrom(service.signOut());

    expect(result).toBe(true);
    // There is no refresh token anywhere to revoke (never an empty one), but the impersonation
    // token itself is still killed server-side.
    expect(formsPosted(post)).toEqual([
      { token: impersonation, token_type_hint: 'access_token', client_id: 'aurora' },
    ]);
    expect(store.authenticated()).toBe(false);
  });

  it('is unchanged for a normal session: revokes the active refresh token and clears', async () => {
    const store = new TokenStore();
    store.setCredentials({ accessToken: normalToken(), refreshToken: 'own-refresh' });
    const post = revokeOk();
    const { service } = makeServiceWithStore(store, post);

    const result = await firstValueFrom(service.signOut());

    expect(result).toBe(true);
    expect(formsPosted(post)).toEqual([{ token: 'own-refresh', client_id: 'aurora' }]);
    expect(store.authenticated()).toBe(false);
  });
});

/**
 * `signIn()` only creates the hub session cookie (`POST /o-auth/sign-in`, 204): the tokens come
 * later from the authorization code redeemed at `/auth/callback`, so it must never touch the store.
 */
describe('AuthenticationAuroraAdapterService — signIn()', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  function setup(post: ReturnType<typeof vi.fn>) {
    const store = new TokenStore();
    const setCredentials = vi.spyOn(store, 'setCredentials');
    const clear = vi.spyOn(store, 'clear');
    const { service } = makeServiceWithStore(store, post);
    return { store, setCredentials, clear, service };
  }

  it('POSTs the credentials as JSON to /o-auth/sign-in with cookies enabled and never touches the token store', async () => {
    const post = vi.fn().mockReturnValue(of(null));
    const { store, setCredentials, clear, service } = setup(post);

    const result = await firstValueFrom(
      service.signIn({ email: 'user@example.com', password: 'secret-pass' }),
    );

    expect(result).toEqual({ status: 'signed-in' });
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      'http://localhost:8080/api/o-auth/sign-in',
      { username: 'user@example.com', password: 'secret-pass' },
      { withCredentials: true },
    );
    expect(setCredentials).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(store.authenticated()).toBe(false);
  });

  it('surfaces the HTTP error and leaves the token store untouched when the credentials are rejected', async () => {
    const rejection = new HttpErrorResponse({
      status: 400,
      error: { statusCode: 400, error: 'invalid_grant' },
    });
    const post = vi.fn().mockReturnValue(throwError(() => rejection));
    const { setCredentials, clear, service } = setup(post);

    await expect(
      firstValueFrom(service.signIn({ email: 'user@example.com', password: 'wrong-pass' })),
    ).rejects.toBe(rejection);

    expect(setCredentials).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
  });
});

/**
 * Second factor (design D11): a 200 from `/sign-in` carries `{ step, challenge }`; the three
 * follow-up endpoints are cookie-setting REST calls. None of them may touch the token store: the
 * tokens still arrive through the authorization code redeemed at `/auth/callback`.
 */
describe('AuthenticationAuroraAdapterService — second factor', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  function setup(post: ReturnType<typeof vi.fn>) {
    const store = new TokenStore();
    const setCredentials = vi.spyOn(store, 'setCredentials');
    const clear = vi.spyOn(store, 'clear');
    const { service } = makeServiceWithStore(store, post);
    return { store, setCredentials, clear, service };
  }

  it('signIn resolves second-factor with the step and the challenge when the answer is 200', async () => {
    const post = vi.fn().mockReturnValue(of({ step: 'totp', challenge: 'chal-1' }));
    const { service } = setup(post);

    const outcome = await firstValueFrom(
      service.signIn({ email: 'user@example.com', password: 'secret-pass' }),
    );

    expect(outcome).toEqual({ status: 'second-factor', step: 'totp', challenge: 'chal-1' });
  });

  it('signIn resolves signed-in when the answer is 204 (empty body)', async () => {
    const { service } = setup(vi.fn().mockReturnValue(of(null)));

    const outcome = await firstValueFrom(
      service.signIn({ email: 'user@example.com', password: 'secret-pass' }),
    );

    expect(outcome).toEqual({ status: 'signed-in' });
  });

  it('verifySecondFactor posts the challenge and the code to /sign-in/two-factor with cookies', async () => {
    const post = vi.fn().mockReturnValue(of(null));
    const { service, setCredentials, clear } = setup(post);

    const result = await firstValueFrom(service.verifySecondFactor('chal-1', { code: '123456' }));

    expect(result).toBe(true);
    expect(post).toHaveBeenCalledWith(
      'http://localhost:8080/api/o-auth/sign-in/two-factor',
      { challenge: 'chal-1', code: '123456' },
      { withCredentials: true },
    );
    expect(setCredentials).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
  });

  it('verifySecondFactor sends a recovery code without a code key', async () => {
    const post = vi.fn().mockReturnValue(of(null));
    const { service } = setup(post);

    await firstValueFrom(service.verifySecondFactor('chal-1', { recoveryCode: 'ABCD-EFGH' }));

    const body = post.mock.calls[0][1] as Record<string, unknown>;
    expect(body).toEqual({ challenge: 'chal-1', recoveryCode: 'ABCD-EFGH' });
    expect('code' in body).toBe(false);
  });

  it('verifySecondFactor surfaces the HTTP error for the form to map', async () => {
    const refusal = new HttpErrorResponse({ status: 400, error: { error: 'invalid_code' } });
    const { service } = setup(vi.fn().mockReturnValue(throwError(() => refusal)));

    await expect(firstValueFrom(service.verifySecondFactor('c', { code: '000000' }))).rejects.toBe(
      refusal,
    );
  });

  it('startTwoFactorEnrollment posts the challenge and returns the otpauth URI and the secret', async () => {
    const post = vi
      .fn()
      .mockReturnValue(of({ otpauthUri: 'otpauth://totp/x?secret=S', secret: 'S' }));
    const { service, setCredentials } = setup(post);

    const enrollment = await firstValueFrom(service.startTwoFactorEnrollment('chal-1'));

    expect(enrollment).toEqual({ otpauthUri: 'otpauth://totp/x?secret=S', secret: 'S' });
    expect(post).toHaveBeenCalledWith(
      'http://localhost:8080/api/o-auth/sign-in/two-factor/enrollment',
      { challenge: 'chal-1' },
      { withCredentials: true },
    );
    expect(setCredentials).not.toHaveBeenCalled();
  });

  it('confirmTwoFactorEnrollment posts challenge and code and returns the recovery codes', async () => {
    const post = vi.fn().mockReturnValue(of({ recoveryCodes: ['A', 'B'] }));
    const { service, setCredentials, clear } = setup(post);

    const codes = await firstValueFrom(service.confirmTwoFactorEnrollment('chal-1', '654321'));

    expect(codes).toEqual(['A', 'B']);
    expect(post).toHaveBeenCalledWith(
      'http://localhost:8080/api/o-auth/sign-in/two-factor/enrollment/confirmation',
      { challenge: 'chal-1', code: '654321' },
      { withCredentials: true },
    );
    expect(setCredentials).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
  });
});

/** Both password-reset endpoints are public REST calls answering 200 `true`. */
describe('AuthenticationAuroraAdapterService — password reset', () => {
  function setup(post: ReturnType<typeof vi.fn>) {
    return makeServiceWithStore(new TokenStore(), post).service;
  }

  it('forgotPassword POSTs { email } to /iam/user/forgot-password and maps the answer to true', async () => {
    const post = vi.fn().mockReturnValue(of(true));
    const service = setup(post);

    const result = await firstValueFrom(service.forgotPassword('user@example.com'));

    expect(result).toBe(true);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('http://localhost:8080/api/iam/user/forgot-password', {
      email: 'user@example.com',
    });
  });

  it('resetPassword POSTs { token, password } to /iam/user/reset-password and maps the answer to true', async () => {
    const post = vi.fn().mockReturnValue(of(true));
    const service = setup(post);

    const result = await firstValueFrom(service.resetPassword('new-secret-pass', 'tok-123'));

    expect(result).toBe(true);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('http://localhost:8080/api/iam/user/reset-password', {
      token: 'tok-123',
      password: 'new-secret-pass',
    });
  });

  it('resetPassword surfaces the HTTP error so the form can read its translation key', async () => {
    const refusal = new HttpErrorResponse({
      status: 400,
      error: { statusCode: 400, translation: 'iam.error.invalidPasswordResetToken' },
    });
    const service = setup(vi.fn().mockReturnValue(throwError(() => refusal)));

    await expect(firstValueFrom(service.resetPassword('new-secret-pass', 'bad'))).rejects.toBe(
      refusal,
    );
  });
});
