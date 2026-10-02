/**
 * Tests for localCallbackGuard — the SPA's own `/auth/callback`, which redeems the authorization
 * code with the PKCE verifier. The satellite `/callback` keeps its own guard.
 */
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { GuardResult } from '@angular/router';
import {
  ActivatedRouteSnapshot,
  ParamMap,
  RedirectCommand,
  Router,
  UrlTree,
} from '@angular/router';
import { firstValueFrom, type Observable } from 'rxjs';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { AUTHORIZATION_REQUEST_KEY } from '../shared/authorization-request';
import { LandingResolverService } from '../shared/landing-resolver.service';
import { TokenStore } from '../shared/token-store.service';
import { localCallbackGuard } from './local-callback.guard';

const ERROR_TREE = Symbol('callback-error-tree') as unknown as UrlTree;

function makeRoute(params: Record<string, string>): ActivatedRouteSnapshot {
  return {
    queryParamMap: {
      get: (key: string): string | null => params[key] ?? null,
      has: (key: string): boolean => key in params,
    } as unknown as ParamMap,
  } as unknown as ActivatedRouteSnapshot;
}

function setup() {
  const setCredentials = vi.fn();
  const resolve = vi.fn((redirectURL: string) => Promise.resolve(redirectURL || '/'));
  const createUrlTree = vi.fn((commands: string[]) =>
    commands[0] === '/callback-error' ? ERROR_TREE : (commands as unknown as UrlTree),
  );
  const parseUrl = vi.fn((url: string) => ({ parsed: url }) as unknown as UrlTree);

  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: Router, useValue: { createUrlTree, parseUrl } },
      { provide: TokenStore, useValue: { setCredentials } },
      { provide: LandingResolverService, useValue: { resolve } },
    ],
  });
  const http = TestBed.inject(HttpTestingController);

  const run = (params: Record<string, string>): Promise<GuardResult> =>
    firstValueFrom(
      TestBed.runInInjectionContext(() =>
        localCallbackGuard(makeRoute(params), null!),
      ) as Observable<GuardResult>,
    );
  return { http, setCredentials, resolve, parseUrl, run };
}

function pending(request: { state: string; codeVerifier: string; redirectURL: string }): void {
  sessionStorage.setItem(AUTHORIZATION_REQUEST_KEY, JSON.stringify(request));
}

beforeEach(() => {
  sessionStorage.clear();
  vi.stubGlobal('location', { ...window.location, origin: 'http://localhost:4200' });
});

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe('localCallbackGuard', () => {
  it('redeems the code with one form-urlencoded POST and no Authorization header', async () => {
    pending({ state: 's1', codeVerifier: 'v1', redirectURL: '/iam/accounts' });
    const { http, setCredentials, resolve, parseUrl, run } = setup();

    const result = run({ code: 'c1', state: 's1' });

    const req = http.expectOne('http://localhost:8080/api/o-auth/token');
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.has('Authorization')).toBe(false);
    // The wire Content-Type is derived from the body type when the request is sent.
    expect(req.request.detectContentTypeHeader()).toContain('application/x-www-form-urlencoded');
    const body = new URLSearchParams(req.request.body.toString());
    expect(Object.fromEntries(body)).toEqual({
      grant_type: 'authorization_code',
      code: 'c1',
      redirect_uri: 'http://localhost:4200/auth/callback',
      code_verifier: 'v1',
      client_id: 'aurora',
    });
    req.flush({ access_token: 'a', refresh_token: 'r', token_type: 'Bearer', expires_in: 900 });
    const outcome = await result;

    expect(setCredentials).toHaveBeenCalledWith({ accessToken: 'a', refreshToken: 'r' });
    expect(sessionStorage.getItem(AUTHORIZATION_REQUEST_KEY)).toBeNull();
    expect(resolve).toHaveBeenCalledWith('/iam/accounts');
    // The guard returns the landing as its redirect, replacing /auth/callback in history.
    expect(outcome).toBeInstanceOf(RedirectCommand);
    expect(parseUrl).toHaveBeenCalledWith('/iam/accounts');
    expect((outcome as RedirectCommand).navigationBehaviorOptions).toEqual({ replaceUrl: true });
    http.verify();
  });

  it('redirects to / when the landing target is empty, instead of cancelling the navigation', async () => {
    pending({ state: 's1', codeVerifier: 'v1', redirectURL: '' });
    const { http, parseUrl, run } = setup();

    const result = run({ code: 'c1', state: 's1' });
    http
      .expectOne('http://localhost:8080/api/o-auth/token')
      .flush({ access_token: 'a', refresh_token: 'r', token_type: 'Bearer', expires_in: 900 });
    const outcome = await result;

    expect(outcome).toBeInstanceOf(RedirectCommand);
    expect(parseUrl).toHaveBeenCalledWith('/');
    expect((outcome as RedirectCommand).navigationBehaviorOptions).toEqual({ replaceUrl: true });
  });

  it('refuses a state mismatch without any token request', async () => {
    pending({ state: 's1', codeVerifier: 'v1', redirectURL: '/' });
    const { http, setCredentials, resolve, run } = setup();

    const result = await run({ code: 'c1', state: 'forged' });

    http.expectNone('http://localhost:8080/api/o-auth/token');
    expect(result).toBe(ERROR_TREE);
    expect(setCredentials).not.toHaveBeenCalled();
    expect(resolve).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(AUTHORIZATION_REQUEST_KEY)).toBeNull();
  });

  it('refuses a callback with no pending request', async () => {
    const { http, run } = setup();

    const result = await run({ code: 'c1', state: 's1' });

    http.expectNone('http://localhost:8080/api/o-auth/token');
    expect(result).toBe(ERROR_TREE);
  });

  it('goes to /callback-error without retrying when the exchange fails', async () => {
    pending({ state: 's1', codeVerifier: 'v1', redirectURL: '/iam/accounts' });
    const { http, setCredentials, resolve, run } = setup();

    const result = run({ code: 'c1', state: 's1' });
    http
      .expectOne('http://localhost:8080/api/o-auth/token')
      .flush({ error: 'invalid_grant' }, { status: 400, statusText: 'Bad Request' });

    expect(await result).toBe(ERROR_TREE);
    http.expectNone('http://localhost:8080/api/o-auth/token');
    expect(setCredentials).not.toHaveBeenCalled();
    expect(resolve).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(AUTHORIZATION_REQUEST_KEY)).toBeNull();
  });
});
