/**
 * `sessionCallbackGuard`: the callback of both strategies (`/auth/callback` and `/callback`). The
 * backend redeems the code and answers the session state.
 */
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, GuardResult } from '@angular/router';
import { RedirectCommand, Router, UrlTree } from '@angular/router';
import { firstValueFrom, type Observable } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { BrowserSessionApi } from '../shared/browser-session.api';
import { LandingResolverService } from '../shared/landing-resolver.service';
import { SessionStore, type BrowserSessionState } from '../shared/session-store.service';
import { sessionCallbackGuard } from './session-callback.guard';

const SIGNED_IN: BrowserSessionState = {
  isAuthenticated: true,
  accountId: 'operator-1',
  actorAccountId: null,
  identityKey: 'key-1',
  expiresAt: '2030-01-01T00:00:00.000Z',
};

const URL_OF_TOKEN = 'http://localhost:8080/api/auth/token';

function setup() {
  const resolve = vi.fn((redirectURL: string | null) => Promise.resolve(redirectURL ?? '/'));
  const parseUrl = vi.fn((url: string) => ({ parsed: url }) as unknown as UrlTree);

  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      SessionStore,
      BrowserSessionApi,
      { provide: Router, useValue: { parseUrl } },
      { provide: LandingResolverService, useValue: { resolve } },
    ],
  });

  const run = (params: Record<string, string>): Promise<GuardResult> =>
    firstValueFrom(
      TestBed.runInInjectionContext(() =>
        sessionCallbackGuard(
          {
            queryParamMap: { get: (key: string) => params[key] ?? null },
          } as unknown as ActivatedRouteSnapshot,
          null!,
        ),
      ) as Observable<GuardResult>,
    );

  return {
    run,
    resolve,
    store: TestBed.inject(SessionStore),
    http: TestBed.inject(HttpTestingController),
  };
}

/** The guard answers a redirect that replaces the history entry holding the code and the state. */
function redirectOf(result: GuardResult): string {
  expect(result).toBeInstanceOf(RedirectCommand);
  const command = result as RedirectCommand;
  expect(command.navigationBehaviorOptions).toEqual({ replaceUrl: true });
  return (command.redirectTo as unknown as { parsed: string }).parsed;
}

beforeEach(() => sessionStorage.clear());
afterEach(() => sessionStorage.clear());

describe('sessionCallbackGuard', () => {
  it('sends code and state once, stores the state and hands redirectURL to the landing', async () => {
    const { run, resolve, store, http } = setup();
    sessionStorage.setItem('redirectURL', '/iam/accounts');

    const done = run({ code: 'c1', state: 's1' });
    const request = http.expectOne(URL_OF_TOKEN);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ code: 'c1', state: 's1' });
    expect(request.request.withCredentials).toBe(true);
    request.flush(SIGNED_IN);

    expect(redirectOf(await done)).toBe('/iam/accounts');
    expect(store.identityKey()).toBe('key-1');
    expect(resolve).toHaveBeenCalledExactlyOnceWith('/iam/accounts');
    expect(sessionStorage.getItem('redirectURL')).toBeNull();
    http.verify();
  });

  it('gives the landing no explicit redirect when none was pending', async () => {
    const { run, resolve, http } = setup();

    const done = run({ code: 'c1', state: 's1' });
    http.expectOne(URL_OF_TOKEN).flush(SIGNED_IN);
    await done;

    expect(resolve).toHaveBeenCalledExactlyOnceWith(null);
  });

  it.each([
    ['invalid_grant', 400],
    ['session_unavailable', 503],
  ])(
    'goes to /callback-error on %s, deletes redirectURL and starts nothing again',
    async (error, status) => {
      const { run, store, http } = setup();
      sessionStorage.setItem('redirectURL', '/iam/accounts');
      const hrefBefore = window.location.href;

      const done = run({ code: 'c1', state: 'forged' });
      http.expectOne(URL_OF_TOKEN).flush({ error }, { status, statusText: 'Refused' });

      expect(redirectOf(await done)).toBe('/callback-error');
      expect(sessionStorage.getItem('redirectURL')).toBeNull();
      expect(store.authenticated()).toBe(false);
      expect(window.location.href).toBe(hrefBefore);
      http.verify();
    },
  );

  it.each([[{}], [{ code: 'c1' }], [{ state: 's1' }]])(
    'goes to /callback-error without a request for %o',
    async (params) => {
      const { run, http } = setup();
      sessionStorage.setItem('redirectURL', '/iam/accounts');

      expect(redirectOf(await run(params as Record<string, string>))).toBe('/callback-error');
      expect(sessionStorage.getItem('redirectURL')).toBeNull();
      http.verify();
    },
  );
});
