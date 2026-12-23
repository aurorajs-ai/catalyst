/**
 * `/sign-out`: ends the browser session once and then leaves for the logout of the OWN backend, in
 * both strategies. The real adapter runs, so the requests are the ones the backend would get.
 */
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  AuthenticationAuroraAdapterService,
  AuthenticationService,
  BrowserSessionApi,
  LandingResolverService,
  SessionRecoveryCoordinatorService,
  SessionStore,
} from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local' as 'local' | 'authorization-code',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { environment } from 'environments/environment';
import SignOutComponent from './sign-out.component';

const LOGOUT_URL = 'http://localhost:8080/api/auth/logout';

const SESSION = {
  isAuthenticated: true,
  accountId: 'account-1',
  actorAccountId: null,
  identityKey: 'key-one',
  expiresAt: '2030-01-01T00:00:00.000Z',
};

describe.each(['local', 'authorization-code'] as const)('SignOutComponent — %s', (strategy) => {
  let visited: string[];

  beforeEach(() => {
    visited = [];
    vi.stubGlobal('location', {
      set href(value: string) {
        visited.push(value);
      },
      origin: 'http://localhost:4200',
    });
    (environment as { authStrategy: string }).authStrategy = strategy;
  });

  afterEach(() => vi.unstubAllGlobals());

  function signOutPage() {
    TestBed.configureTestingModule({
      providers: [
        SignOutComponent,
        provideHttpClient(),
        provideHttpClientTesting(),
        SessionStore,
        BrowserSessionApi,
        { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
        { provide: LandingResolverService, useValue: {} },
        { provide: SessionRecoveryCoordinatorService, useValue: {} },
        { provide: TranslocoService, useValue: {} },
      ],
    });
    const store = TestBed.inject(SessionStore);
    store.set(SESSION);
    TestBed.inject(SignOutComponent).ngOnInit();
    return { store, http: TestBed.inject(HttpTestingController) };
  }

  it('ends the session with one request without a token, then leaves for the logout of its backend', () => {
    const { store, http } = signOutPage();

    const request = http.expectOne(LOGOUT_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.has('Authorization')).toBe(false);
    expect(visited).toEqual([]);

    request.flush({ ok: true });

    expect(store.authenticated()).toBe(false);
    expect(visited).toEqual([LOGOUT_URL]);
    http.verify();
  });

  it('clears the state and leaves too when the request fails', () => {
    const { store, http } = signOutPage();

    http.expectOne(LOGOUT_URL).flush(null, { status: 500, statusText: 'Server Error' });

    expect(store.authenticated()).toBe(false);
    expect(visited).toEqual([LOGOUT_URL]);
    http.verify();
  });
});
