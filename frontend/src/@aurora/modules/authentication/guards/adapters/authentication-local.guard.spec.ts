/**
 * Tests for authenticationLocalGuard — the `AUTH_GUARD` of the local strategy. An unauthenticated
 * navigation starts an authorization code + PKCE request instead of rendering a login form.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { firstValueFrom, isObservable, of, type Observable } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { AuthenticationService } from '../../shared/authentication.service';
import {
  AUTHORIZATION_REQUEST_KEY,
  readPendingAuthorizationRequest,
} from '../../shared/authorization-request';
import { SessionRecoveryCoordinatorService } from '../../shared/session-recovery-coordinator.service';
import { authenticationLocalGuard } from './authentication-local.guard';

let assignedHref = '';

function run(url: string, authenticated: boolean, reloading = false): Promise<unknown> {
  TestBed.configureTestingModule({
    providers: [
      { provide: AuthenticationService, useValue: { check: () => of(authenticated) } },
      { provide: SessionRecoveryCoordinatorService, useValue: { isReloadingTab: () => reloading } },
    ],
  });
  const result = TestBed.runInInjectionContext(() =>
    authenticationLocalGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );
  return isObservable(result)
    ? firstValueFrom(result as Observable<unknown>)
    : Promise.resolve(result);
}

beforeEach(() => {
  sessionStorage.clear();
  assignedHref = '';
  vi.stubGlobal('location', {
    ...window.location,
    origin: 'http://localhost:4200',
    get href() {
      return assignedHref;
    },
    set href(value: string) {
      assignedHref = value;
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe('authenticationLocalGuard', () => {
  it('lets an authenticated user through without starting any request', async () => {
    const result = await run('/iam/accounts', true);

    expect(result).toBe(true);
    expect(sessionStorage.getItem(AUTHORIZATION_REQUEST_KEY)).toBeNull();
    expect(assignedHref).toBe('');
  });

  it('starts the authorization request with the requested URL when unauthenticated', async () => {
    const result = await run('/iam/accounts', false);
    // The PKCE challenge is derived asynchronously; wait for the navigation it ends with.
    await vi.waitFor(() => expect(assignedHref).not.toBe(''));

    expect(result).toBe(false);
    expect(readPendingAuthorizationRequest()?.redirectURL).toBe('/iam/accounts');
    const url = new URL(assignedHref);
    expect(`${url.origin}${url.pathname}`).toBe('http://localhost:8080/api/o-auth/authorize');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:4200/auth/callback');
  });

  it('never records /sign-out as the post-login destination', async () => {
    await run('/sign-out', false);
    await vi.waitFor(() => expect(assignedHref).not.toBe(''));

    expect(readPendingAuthorizationRequest()?.redirectURL).toBe('');
  });

  it('starts no authorization request while the coordinator is reloading the tab', async () => {
    const result = await run('/iam/accounts', false, true);
    // Give a wrongly started request time to reach the navigation before asserting its absence.
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(result).toBe(false);
    expect(readPendingAuthorizationRequest()).toBeNull();
    expect(assignedHref).toBe('');
  });
});
