/**
 * `AuthenticationAuroraAdapterService` over the browser session: every session action calls its
 * backend endpoint and writes to the `SessionStore` only the state that the backend answered.
 */
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { firstValueFrom, forkJoin } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { BrowserSessionApi } from '../browser-session.api';
import { LandingResolverService } from '../landing-resolver.service';
import { SessionRecoveryCoordinatorService } from '../session-recovery-coordinator.service';
import { SessionStore, type BrowserSessionState } from '../session-store.service';
import { AuthenticationAuroraAdapterService } from './authentication-aurora-adapter.service';

const API = 'http://localhost:8080/api';

const OPERATOR: BrowserSessionState = {
  isAuthenticated: true,
  accountId: 'operator-1',
  actorAccountId: null,
  identityKey: 'key-operator',
  expiresAt: '2030-01-01T00:00:00.000Z',
};

const IMPERSONATED: BrowserSessionState = {
  isAuthenticated: true,
  accountId: 'target-1',
  actorAccountId: 'operator-1',
  identityKey: 'key-target',
  expiresAt: '2030-01-01T00:00:00.000Z',
};

const ANONYMOUS: BrowserSessionState = {
  isAuthenticated: false,
  accountId: null,
  actorAccountId: null,
  identityKey: null,
  expiresAt: null,
};

const refusal = (statusCode: number, error: string, translation?: string) => ({
  statusCode,
  error,
  message: 'Refused',
  ...(translation && { translation }),
});

let toastError: ReturnType<typeof vi.spyOn>;
let toastInfo: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  toastError = vi.spyOn(toast, 'error').mockImplementation(() => undefined as never);
  toastInfo = vi.spyOn(toast, 'info').mockImplementation(() => undefined as never);
});

afterEach(() => {
  toastError.mockRestore();
  toastInfo.mockRestore();
});

function setup(initial?: BrowserSessionState) {
  const apply = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      SessionStore,
      BrowserSessionApi,
      SessionRecoveryCoordinatorService,
      AuthenticationAuroraAdapterService,
      { provide: LandingResolverService, useValue: { apply } },
      { provide: Router, useValue: { url: '/iam/accounts' } },
      { provide: TranslocoService, useValue: { translate: (key: string) => `[${key}]` } },
    ],
  });
  const store = TestBed.inject(SessionStore);
  if (initial) store.set(initial);
  return {
    store,
    apply,
    service: TestBed.inject(AuthenticationAuroraAdapterService),
    http: TestBed.inject(HttpTestingController),
  };
}

describe('AuthenticationAuroraAdapterService — check()', () => {
  it('sends one GET /auth/session for several callers, with the cookie and the header', async () => {
    const { service, store, http } = setup();

    const answers = firstValueFrom(forkJoin([service.check(), service.check(), service.check()]));
    const request = http.expectOne(`${API}/auth/session`);
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-Aurora-Session')).toBeTruthy();
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush(OPERATOR);

    expect(await answers).toEqual([true, true, true]);
    expect(store.accountId()).toBe('operator-1');
    expect(store.identityKey()).toBe('key-operator');
    http.verify();
  });

  it('answers from the store afterwards', async () => {
    const { service, http } = setup(OPERATOR);

    expect(await firstValueFrom(service.check())).toBe(true);
    http.verify();
  });

  it('answers false, without navigating, when the backend reports no session', async () => {
    const { service, store, http, apply } = setup();

    const answer = firstValueFrom(service.check());
    http.expectOne(`${API}/auth/session`).flush(ANONYMOUS);

    expect(await answer).toBe(false);
    expect(store.isLoaded()).toBe(true);
    expect(apply).not.toHaveBeenCalled();
  });

  it('reports an impersonated session again after a reload', async () => {
    const { service, store, http } = setup();

    const answer = firstValueFrom(service.check());
    http.expectOne(`${API}/auth/session`).flush(IMPERSONATED);

    expect(await answer).toBe(true);
    expect(store.isImpersonating()).toBe(true);
    expect(store.actorAccountId()).toBe('operator-1');
  });

  it('errors, and reads again next time, when the state cannot be read', async () => {
    const { service, store, http } = setup();

    const failed = firstValueFrom(service.check());
    http
      .expectOne(`${API}/auth/session`)
      .flush(refusal(503, 'session_unavailable'), { status: 503, statusText: 'Unavailable' });
    await expect(failed).rejects.toBeInstanceOf(HttpErrorResponse);
    expect(store.isLoaded()).toBe(false);

    const retried = firstValueFrom(service.check());
    http.expectOne(`${API}/auth/session`).flush(OPERATOR);
    expect(await retried).toBe(true);
  });
});

describe('AuthenticationAuroraAdapterService — signOut()', () => {
  it('posts to /auth/logout with the cookie and the key, sends no token, and clears', async () => {
    const { service, store, http } = setup(OPERATOR);

    const done = firstValueFrom(service.signOut());
    const request = http.expectOne(`${API}/auth/logout`);
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.headers.get('X-Aurora-Session')).toBe('key-operator');
    expect(request.request.body).toEqual({});
    request.flush({ ok: true });

    expect(await done).toBe(true);
    expect(store.authenticated()).toBe(false);
  });

  it('clears the state and completes with true when the request fails', async () => {
    const { service, store, http } = setup(OPERATOR);
    const seen: boolean[] = [];
    let authenticatedAtEmission: boolean | undefined;
    let completed = false;

    service.signOut().subscribe({
      next: (value) => {
        seen.push(value);
        authenticatedAtEmission = store.authenticated();
      },
      complete: () => (completed = true),
    });
    http.expectOne(`${API}/auth/logout`).error(new ProgressEvent('error'));

    expect(seen).toEqual([true]);
    expect(authenticatedAtEmission).toBe(false);
    expect(completed).toBe(true);
  });
});

describe('AuthenticationAuroraAdapterService — impersonate()', () => {
  it('posts the target with the current key, takes the new state and reloads through the landing', async () => {
    const { service, store, http, apply } = setup(OPERATOR);

    const done = firstValueFrom(service.impersonate('target-1'));
    const request = http.expectOne(`${API}/auth/impersonation`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ targetAccountId: 'target-1' });
    expect(request.request.headers.get('X-Aurora-Session')).toBe('key-operator');
    expect(request.request.withCredentials).toBe(true);
    expect(apply).not.toHaveBeenCalled();
    request.flush(IMPERSONATED);

    expect(await done).toBe(true);
    expect(store.accountId()).toBe('target-1');
    expect(store.isImpersonating()).toBe(true);
    expect(apply).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('keeps the identity and shows the translated refusal', async () => {
    const { service, store, http, apply } = setup(OPERATOR);

    const done = firstValueFrom(service.impersonate('target-1'));
    http
      .expectOne(`${API}/auth/impersonation`)
      .flush(refusal(403, 'Forbidden', 'navigation.Impersonation.Errors.TargetPrivileged'), {
        status: 403,
        statusText: 'Forbidden',
      });

    expect(await done).toBe(false);
    expect(store.identityKey()).toBe('key-operator');
    expect(apply).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledExactlyOnceWith(
      '[navigation.Impersonation.Errors.TargetPrivileged]',
    );
  });

  it('shows a generic notice when a refusal carries no translation key', async () => {
    const { service, http } = setup(OPERATOR);

    const done = firstValueFrom(service.impersonate('target-1'));
    http.expectOne(`${API}/auth/impersonation`).error(new ProgressEvent('error'));

    expect(await done).toBe(false);
    expect(toastError).toHaveBeenCalledExactlyOnceWith('[SomethingWentWrong]');
  });

  it('leaves a session failure to the coordinator', async () => {
    const { service, store, http } = setup(OPERATOR);

    const done = firstValueFrom(service.impersonate('target-1'));
    http
      .expectOne(`${API}/auth/impersonation`)
      .flush(refusal(503, 'session_unavailable'), { status: 503, statusText: 'Unavailable' });

    expect(await done).toBe(false);
    expect(store.authenticated()).toBe(true);
    expect(toastError).not.toHaveBeenCalled();
    expect(toastInfo).toHaveBeenCalledExactlyOnceWith(
      '[navigation.Session.UnavailableNotice]',
      expect.anything(),
    );
  });
});

describe('AuthenticationAuroraAdapterService — stopImpersonation()', () => {
  it('deletes the impersonation with the current key and reloads for the operator', async () => {
    const { service, store, http, apply } = setup(IMPERSONATED);

    const done = firstValueFrom(service.stopImpersonation());
    const request = http.expectOne(`${API}/auth/impersonation`);
    expect(request.request.method).toBe('DELETE');
    expect(request.request.headers.get('X-Aurora-Session')).toBe('key-target');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ ...OPERATOR, identityKey: 'key-operator-2' });

    expect(await done).toBe(true);
    expect(store.accountId()).toBe('operator-1');
    expect(store.isImpersonating()).toBe(false);
    expect(apply).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('answers false, without reload, when the backend reports the same identity', async () => {
    const { service, http, apply } = setup(OPERATOR);

    const done = firstValueFrom(service.stopImpersonation());
    http.expectOne(`${API}/auth/impersonation`).flush(OPERATOR);

    expect(await done).toBe(false);
    expect(apply).not.toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });

  it('says that the impersonation did not end when the backend cannot be reached', async () => {
    const { service, store, http } = setup(IMPERSONATED);

    const done = firstValueFrom(service.stopImpersonation());
    http.expectOne(`${API}/auth/impersonation`).error(new ProgressEvent('error'));

    expect(await done).toBe(false);
    expect(store.isImpersonating()).toBe(true);
    expect(toastError).toHaveBeenCalledExactlyOnceWith('[navigation.Impersonation.NotEndedNotice]');
  });
});

describe('AuthenticationAuroraAdapterService — signIn()', () => {
  it('POSTs the credentials as JSON with cookies and leaves the session store unchanged', async () => {
    const { service, store, http } = setup();

    const done = firstValueFrom(service.signIn({ email: 'user@example.com', password: 'plain' }));
    const request = http.expectOne(`${API}/o-auth/sign-in`);
    expect(request.request.body).toEqual({ username: 'user@example.com', password: 'plain' });
    expect(request.request.withCredentials).toBe(true);
    request.flush(null, { status: 204, statusText: 'No Content' });

    expect(await done).toEqual({ status: 'signed-in' });
    expect(store.isLoaded()).toBe(false);
    http.verify();
  });

  it('surfaces the HTTP error when the credentials are rejected', async () => {
    const { service, store, http } = setup();

    const done = firstValueFrom(service.signIn({ email: 'user@example.com', password: 'wrong' }));
    http
      .expectOne(`${API}/o-auth/sign-in`)
      .flush({ error: 'invalid_grant' }, { status: 400, statusText: 'Bad Request' });

    await expect(done).rejects.toMatchObject({ status: 400 });
    expect(store.isLoaded()).toBe(false);
  });
});

describe('AuthenticationAuroraAdapterService — second factor', () => {
  it('signIn resolves second-factor with the step and the challenge when the answer is 200', async () => {
    const { service, http } = setup();

    const done = firstValueFrom(service.signIn({ email: 'user@example.com', password: 'plain' }));
    http.expectOne(`${API}/o-auth/sign-in`).flush({ step: 'totp', challenge: 'c-1' });

    expect(await done).toEqual({ status: 'second-factor', step: 'totp', challenge: 'c-1' });
  });

  it('verifySecondFactor posts the challenge and the code with cookies', async () => {
    const { service, http } = setup();

    const done = firstValueFrom(service.verifySecondFactor('c-1', { code: '123456' }));
    const request = http.expectOne(`${API}/o-auth/sign-in/two-factor`);
    expect(request.request.body).toEqual({ challenge: 'c-1', code: '123456' });
    expect(request.request.withCredentials).toBe(true);
    request.flush(null);

    expect(await done).toBe(true);
  });

  it('verifySecondFactor sends a recovery code without a code key', async () => {
    const { service, http } = setup();

    const done = firstValueFrom(service.verifySecondFactor('c-1', { recoveryCode: 'r-1' }));
    const request = http.expectOne(`${API}/o-auth/sign-in/two-factor`);
    expect(request.request.body).toEqual({ challenge: 'c-1', recoveryCode: 'r-1' });
    request.flush(null);
    await done;
  });

  it('verifySecondFactor surfaces the HTTP error for the form to map', async () => {
    const { service, http } = setup();

    const done = firstValueFrom(service.verifySecondFactor('c-1', { code: '000000' }));
    http
      .expectOne(`${API}/o-auth/sign-in/two-factor`)
      .flush({ error: 'invalid_code' }, { status: 400, statusText: 'Bad Request' });

    await expect(done).rejects.toMatchObject({ status: 400 });
  });

  it('startTwoFactorEnrollment posts the challenge and returns the URI and the secret', async () => {
    const { service, http } = setup();

    const done = firstValueFrom(service.startTwoFactorEnrollment('c-1'));
    const request = http.expectOne(`${API}/o-auth/sign-in/two-factor/enrollment`);
    expect(request.request.body).toEqual({ challenge: 'c-1' });
    expect(request.request.withCredentials).toBe(true);
    request.flush({ otpauthUri: 'otpauth://totp/x', secret: 'base32', extra: true });

    expect(await done).toEqual({ otpauthUri: 'otpauth://totp/x', secret: 'base32' });
  });

  it('confirmTwoFactorEnrollment posts challenge and code and returns the recovery codes', async () => {
    const { service, http } = setup();

    const done = firstValueFrom(service.confirmTwoFactorEnrollment('c-1', '123456'));
    const request = http.expectOne(`${API}/o-auth/sign-in/two-factor/enrollment/confirmation`);
    expect(request.request.body).toEqual({ challenge: 'c-1', code: '123456' });
    expect(request.request.withCredentials).toBe(true);
    request.flush({ recoveryCodes: ['a', 'b'] });

    expect(await done).toEqual(['a', 'b']);
  });
});

describe('AuthenticationAuroraAdapterService — password reset', () => {
  it('forgotPassword POSTs { email } and maps the answer to true', async () => {
    const { service, http } = setup();

    const done = firstValueFrom(service.forgotPassword('user@example.com'));
    const request = http.expectOne(`${API}/iam/user/forgot-password`);
    expect(request.request.body).toEqual({ email: 'user@example.com' });
    request.flush(true);

    expect(await done).toBe(true);
  });

  it('resetPassword POSTs { token, password } and maps the answer to true', async () => {
    const { service, http } = setup();

    const done = firstValueFrom(service.resetPassword('new-plain', 'link-value'));
    const request = http.expectOne(`${API}/iam/user/reset-password`);
    expect(request.request.body).toEqual({ token: 'link-value', password: 'new-plain' });
    request.flush(true);

    expect(await done).toBe(true);
  });

  it('resetPassword surfaces the HTTP error so the form can read its translation key', async () => {
    const { service, http } = setup();

    const done = firstValueFrom(service.resetPassword('new-plain', 'link-value'));
    http
      .expectOne(`${API}/iam/user/reset-password`)
      .flush({ translation: 'auth.x' }, { status: 400, statusText: 'Bad Request' });

    await expect(done).rejects.toMatchObject({ error: { translation: 'auth.x' } });
  });
});
