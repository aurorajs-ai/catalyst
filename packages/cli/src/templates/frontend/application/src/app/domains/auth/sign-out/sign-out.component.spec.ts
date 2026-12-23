/**
 * `/sign-out`: ends the browser session and only then leaves for the logout of the OWN backend, in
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
import { TranslocoTestingModule } from '@jsverse/transloco';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local' as 'local' | 'authorization-code',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { environment } from 'environments/environment';
import navigation from '../../../../../public/i18n/navigation/en.json';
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
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: {}, 'navigation/en': navigation },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
          preloadLangs: true,
        }),
      ],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        SessionStore,
        BrowserSessionApi,
        { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
        { provide: LandingResolverService, useValue: {} },
        { provide: SessionRecoveryCoordinatorService, useValue: {} },
      ],
    });
    const store = TestBed.inject(SessionStore);
    store.set(SESSION);
    const fixture = TestBed.createComponent(SignOutComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    return {
      store,
      http: TestBed.inject(HttpTestingController),
      alert: () => page.querySelector('[role="alert"]')?.textContent ?? null,
      retry: () => page.querySelector('button'),
      render: () => fixture.detectChanges(),
    };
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

  it.each([
    ['the server fails', { status: 500, statusText: 'Server Error' }],
    ['the origin is refused', { status: 403, statusText: 'Forbidden' }],
  ])('stays and offers a retry when %s', (_case, failure) => {
    const { store, http, alert, retry, render } = signOutPage();
    expect(alert()).toBeNull();
    expect(retry()).toBeNull();

    http.expectOne(LOGOUT_URL).flush(null, failure);
    render();

    expect(visited).toEqual([]);
    expect(store.authenticated()).toBe(true);
    expect(alert()).toContain(navigation.Session.SignOutFailedMessage);
    expect(retry()?.textContent).toContain(navigation.Session.Retry);
  });

  it('ends the session with the retry and then leaves', () => {
    const { store, http, alert, retry, render } = signOutPage();
    http.expectOne(LOGOUT_URL).error(new ProgressEvent('error'));
    render();

    retry()!.click();
    render();
    // One attempt at a time: the action is gone while the second request is in flight.
    expect(retry()).toBeNull();
    expect(alert()).toBeNull();

    http.expectOne(LOGOUT_URL).flush({ ok: true });

    expect(store.authenticated()).toBe(false);
    expect(visited).toEqual([LOGOUT_URL]);
    http.verify();
  });
});
