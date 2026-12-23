/**
 * The BFF endpoints of the browser session over HTTP, with the real handlers, verifier store and
 * issuer service. Only what leaves the flow is faked: the session store, the token flow of this
 * backend and the hub.
 */
import {
  ImpersonationTargetPrivilegedError,
  InvalidClientError,
  InvalidGrantError,
  OAuthBrowserSessionIssuerService,
  OAuthBrowserSessionService,
  OAuthCompleteBrowserLoginHandler,
  OAuthCreateImpersonateTokenHandler,
  OAuthCreateTokenHandler,
  OAuthEndBrowserSessionHandler,
  OAuthGetBrowserSessionStateHandler,
  OAuthRevokeTokenHandler,
  OAuthStartBrowserImpersonationHandler,
  OAuthStartBrowserLoginHandler,
  OAuthStartBrowserLogoutHandler,
  OAuthStopBrowserImpersonationHandler,
  PkceVerifierStoreService,
} from '@app/o-auth/flows/index.js';
import {
  AuthenticationJwtGuard,
  BROWSER_SESSION_RESOLVER,
} from '@aurora/modules/authentication/index.js';
import { HttpService } from '@nestjs/axios';
import { type ExecutionContext, INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createHash } from 'node:crypto';
import { of, throwError } from 'rxjs';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import { OAuthBrowserImpersonationController } from './o-auth-browser-impersonation.controller.js';
import { OAuthBrowserSessionController } from './o-auth-browser-session.controller.js';

const ACCOUNT_ID = '0b6e7a1e-52a4-4a57-9d52-6b8f7f0c9a11';
const SECRET = 'the-application-secret';
const BASIC = `Basic ${Buffer.from(`aurora:${SECRET}`).toString('base64')}`;
const ALLOWED_ORIGIN = 'https://app.test';
const EXPIRES_AT = new Date('2030-01-01T12:00:00.000Z');
const jwt = (payload: object) =>
  ['header', Buffer.from(JSON.stringify(payload)).toString('base64url'), 'signature'].join('.');
const ACCESS_TOKEN = jwt({ sub: ACCOUNT_ID });
const REFRESH_TOKEN = 'the-refresh-token';
const PAIR = {
  access_token: ACCESS_TOKEN,
  token_type: 'Bearer',
  expires_in: 300,
  refresh_token: REFRESH_TOKEN,
};
const ANONYMOUS = {
  isAuthenticated: false,
  accountId: null,
  actorAccountId: null,
  identityKey: null,
  expiresAt: null,
};
const AUTHENTICATED = {
  isAuthenticated: true,
  accountId: ACCOUNT_ID,
  actorAccountId: null,
  identityKey: 'the-identity-key',
  expiresAt: EXPIRES_AT.toISOString(),
};

const SESSION_COOKIE = '__Host-Http-aurora-session-aurora';
const LOGIN_COOKIE = '__Host-Http-aurora-login-aurora';
const DELETED_SESSION_COOKIE = `${SESSION_COOKIE}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict`;

describe('browser session endpoints', () => {
  let app: INestApplication<App>;
  let env: Record<string, string>;
  const sessions = {
    open: vi.fn(),
    resolve: vi.fn(),
    end: vi.fn(),
    startImpersonation: vi.fn(),
    endImpersonation: vi.fn(),
  };
  const impersonateHandler = { main: vi.fn() };
  /** The principal that the authentication guard, faked here, would have set. */
  let principal: Record<string, unknown>;
  const createTokenHandler = { main: vi.fn() };
  const revokeTokenHandler = { main: vi.fn() };
  const httpService = { post: vi.fn() };
  const config = { get: (key: string, fallback?: string) => env[key] ?? fallback };

  beforeEach(async () => {
    env = {
      OAUTH_STRATEGY: 'local-provider',
      OAUTH_APPLICATION_CODE: 'aurora',
      OAUTH_APPLICATION_SECRET: SECRET,
      OAUTH_HUB_SERVER_URL: 'https://hub.test',
      OAUTH_REDIRECT_URI: 'https://satellite.test/callback',
      OAUTH_SIGN_IN_FRONTEND_URL: 'https://erp.test',
      APP_FRONTEND_URL: 'https://satellite.test',
      APP_CORS_ORIGIN: ALLOWED_ORIGIN,
    };
    for (const mock of [...Object.values(sessions), createTokenHandler.main, httpService.post]) {
      mock.mockReset();
    }
    revokeTokenHandler.main.mockReset();
    sessions.open.mockResolvedValue({
      sessionToken: 'new-session-token',
      identityKey: 'the-identity-key',
      expiresAt: EXPIRES_AT,
    });
    createTokenHandler.main.mockResolvedValue(PAIR);
    httpService.post.mockReturnValue(of({ data: PAIR }));

    const moduleRef = await Test.createTestingModule({
      controllers: [OAuthBrowserSessionController, OAuthBrowserImpersonationController],
      providers: [
        OAuthStartBrowserLoginHandler,
        OAuthCompleteBrowserLoginHandler,
        OAuthGetBrowserSessionStateHandler,
        OAuthEndBrowserSessionHandler,
        OAuthStartBrowserLogoutHandler,
        OAuthStartBrowserImpersonationHandler,
        OAuthStopBrowserImpersonationHandler,
        OAuthBrowserSessionIssuerService,
        { provide: OAuthCreateImpersonateTokenHandler, useValue: impersonateHandler },
        { provide: PkceVerifierStoreService, useValue: new PkceVerifierStoreService() },
        { provide: OAuthBrowserSessionService, useValue: sessions },
        { provide: OAuthCreateTokenHandler, useValue: createTokenHandler },
        { provide: OAuthRevokeTokenHandler, useValue: revokeTokenHandler },
        { provide: HttpService, useValue: httpService },
        { provide: ConfigService, useValue: config },
        { provide: BROWSER_SESSION_RESOLVER, useValue: {} },
      ],
    })
      .overrideGuard(AuthenticationJwtGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          context.switchToHttp().getRequest().user = principal;
          return true;
        },
      })
      .compile();
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
  });

  afterEach(async () => {
    vi.useRealTimers();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const cookiesOf = (res: request.Response) =>
    ([] as string[]).concat(res.headers['set-cookie'] ?? []);

  /** One navigation to the login: where it goes and the login cookie it leaves. */
  const login = async (loginCookie?: string) => {
    const req = http().get('/auth/login');
    if (loginCookie) req.set('Cookie', loginCookie);
    const res = await req.expect(302);
    const location = new URL(res.headers.location, 'https://backend.test');

    return {
      res,
      location,
      state: location.searchParams.get('state')!,
      cookie: cookiesOf(res)[0].split(';')[0],
    };
  };

  const exchange = (state: string, cookie?: string) => {
    const req = http().post('/auth/token').send({ code: 'the-code', state });
    if (cookie) req.set('Cookie', cookie);
    return req;
  };

  /** What the issuer received, whatever the mode. */
  const exchanges = () =>
    createTokenHandler.main.mock.calls.length + httpService.post.mock.calls.length;

  describe('GET /auth/login', () => {
    it('sends the browser to the authorization endpoint of the hub with PKCE and the application code', async () => {
      env.OAUTH_STRATEGY = 'aurora-hub';

      const { res, location } = await login();

      expect(res.headers.location.startsWith('https://hub.test/api/o-auth/authorize?')).toBe(true);
      expect(Object.fromEntries(location.searchParams)).toEqual({
        client_id: 'aurora',
        redirect_uri: 'https://satellite.test/callback',
        response_type: 'code',
        state: expect.stringMatching(/.{16,}/),
        code_challenge: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
        code_challenge_method: 'S256',
      });
      expect(res.headers['cache-control']).toBe('no-store');
    });

    it('stays on the same backend in local mode, with the callback of its own frontend', async () => {
      const { res, location } = await login();

      expect(res.headers.location.startsWith('/api/o-auth/authorize?')).toBe(true);
      expect(location.searchParams.get('redirect_uri')).toBe('https://erp.test/auth/callback');
      expect(location.searchParams.get('client_id')).toBe('aurora');
      expect(location.searchParams.get('code_challenge_method')).toBe('S256');
    });

    it('takes the default frontend of the seeder when local mode declares none', async () => {
      delete env.OAUTH_SIGN_IN_FRONTEND_URL;

      const { location } = await login();

      expect(location.searchParams.get('redirect_uri')).toBe('http://localhost:4200/auth/callback');
    });

    it('uses a fresh state and challenge for each login', async () => {
      const first = await login();
      const second = await login();

      expect(second.state).not.toBe(first.state);
      expect(second.location.searchParams.get('code_challenge')).not.toBe(
        first.location.searchParams.get('code_challenge'),
      );
    });

    it('binds the browser with a five-minute cookie that scripts and other sites cannot use', async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T10:00:00.000Z') });

      const { res } = await login();

      expect(cookiesOf(res)).toEqual([
        expect.stringMatching(
          new RegExp(
            `^${LOGIN_COOKIE}=[A-Za-z0-9_-]{43}; Path=/; Expires=Wed, 23 Dec 2026 10:05:00 GMT; HttpOnly; Secure; SameSite=Strict$`,
          ),
        ),
      ]);
    });

    it('drops Secure and the prefix of the login cookie when the configuration says so', async () => {
      env.OAUTH_BROWSER_SESSION_COOKIE_SECURE = 'false';

      const { res } = await login();

      expect(cookiesOf(res)[0]).toMatch(
        /^aurora-login-aurora=[^;]+; Path=\/; Expires=[^;]+; HttpOnly; SameSite=Strict$/,
      );
    });

    it('keeps the login cookie for a second tab, and both callbacks are accepted once', async () => {
      const first = await login();
      const second = await login(first.cookie);

      expect(second.cookie).toBe(first.cookie);
      await exchange(first.state, second.cookie).expect(200);
      await exchange(second.state, second.cookie).expect(200);
      await exchange(first.state, second.cookie).expect(400);
      expect(exchanges()).toBe(2);
    });

    it('gives the second tab its five minutes', async () => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T10:00:00.000Z') });
      const first = await login();
      vi.setSystemTime(new Date('2026-12-23T10:04:00.000Z'));

      const second = await login(first.cookie);
      vi.setSystemTime(new Date('2026-12-23T10:08:00.000Z'));

      expect(cookiesOf(second.res)[0]).toContain('Expires=Wed, 23 Dec 2026 10:09:00 GMT');
      await exchange(first.state, second.cookie).expect(400);
      await exchange(second.state, second.cookie).expect(200);
    });

    it('refuses to start a login with OAUTH_STRATEGY=none', async () => {
      env.OAUTH_STRATEGY = 'none';

      const res = await http().get('/auth/login').expect(503);

      expect(res.body).toMatchObject({ error: 'browser_session_disabled' });
      expect(cookiesOf(res)).toEqual([]);
    });
  });

  describe('POST /auth/token', () => {
    const verifierMatches = (verifier: string, location: URL) =>
      expect(createHash('sha256').update(verifier).digest('base64url')).toBe(
        location.searchParams.get('code_challenge'),
      );

    it('runs the grant in process with the Basic method in local mode', async () => {
      const { state, cookie, location } = await login();

      await exchange(state, cookie).set('User-Agent', 'vitest').expect(200);

      expect(httpService.post).not.toHaveBeenCalled();
      const [input] = createTokenHandler.main.mock.calls[0];
      expect(input).toEqual({
        grantType: 'AUTHORIZATION_CODE',
        clientId: 'aurora',
        clientSecret: SECRET,
        clientAuthMethod: 'basic',
        code: 'the-code',
        redirectUri: 'https://erp.test/auth/callback',
        codeVerifier: expect.any(String),
        ipAddress: expect.any(String),
        userAgent: 'vitest',
      });
      verifierMatches(input.codeVerifier, location);
    });

    it('posts the grant to the hub with HTTP Basic and no secret in the body', async () => {
      env.OAUTH_STRATEGY = 'aurora-hub';
      const { state, cookie, location } = await login();

      await exchange(state, cookie).expect(200);

      expect(createTokenHandler.main).not.toHaveBeenCalled();
      const [url, body, options] = httpService.post.mock.calls[0];
      expect(url).toBe('https://hub.test/api/o-auth/token');
      expect(options.headers).toEqual({
        Authorization: BASIC,
        'Content-Type': 'application/x-www-form-urlencoded',
      });
      const form = Object.fromEntries(new URLSearchParams(body as string));
      expect(form).toEqual({
        grant_type: 'authorization_code',
        code: 'the-code',
        redirect_uri: 'https://satellite.test/callback',
        code_verifier: expect.any(String),
      });
      verifierMatches(form.code_verifier, location);
    });

    it.each(['local-provider', 'aurora-hub'])(
      'opens a session and answers with its state and no token (%s)',
      async (strategy) => {
        env.OAUTH_STRATEGY = strategy;
        const { state, cookie } = await login();

        const res = await exchange(state, cookie).expect(200);

        expect(res.body).toEqual(AUTHENTICATED);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(cookiesOf(res)).toEqual([
          `${SESSION_COOKIE}=new-session-token; Path=/; Expires=Tue, 01 Jan 2030 12:00:00 GMT; HttpOnly; Secure; SameSite=Strict`,
        ]);
        expect(sessions.open).toHaveBeenCalledWith({
          accountId: ACCOUNT_ID,
          accessToken: ACCESS_TOKEN,
          refreshToken: REFRESH_TOKEN,
          expiresIn: 300,
        });
        const answer = JSON.stringify([res.headers, res.body]);
        expect(answer).not.toContain(ACCESS_TOKEN);
        expect(answer).not.toContain(REFRESH_TOKEN);
        expect(sessions.end).not.toHaveBeenCalled();
      },
    );

    it('ends the session that the browser held before', async () => {
      const { state, cookie } = await login();

      await exchange(state, `${cookie}; ${SESSION_COOKIE}=previous-session`).expect(200);

      expect(sessions.end).toHaveBeenCalledWith('previous-session');
    });

    it('signs in although the previous session cannot be ended', async () => {
      sessions.end.mockRejectedValue(new Error('database gone'));
      const { state, cookie } = await login();

      const res = await exchange(state, `${cookie}; ${SESSION_COOKIE}=previous-session`).expect(
        200,
      );

      expect(res.body.isAuthenticated).toBe(true);
    });

    it.each([
      ['no login cookie', () => undefined],
      ['the login cookie of another browser', async () => (await login()).cookie],
    ])(
      'runs no exchange for a call with %s, and the login survives it',
      async (_case, foreignCookie) => {
        const { state, cookie } = await login();

        const res = await exchange(state, await foreignCookie()).expect(400);

        expect(res.body).toMatchObject({ error: 'invalid_grant' });
        expect(exchanges()).toBe(0);
        expect(sessions.open).not.toHaveBeenCalled();
        expect(cookiesOf(res)).toEqual([]);
        await exchange(state, cookie).expect(200);
      },
    );

    it('runs no exchange for a state that was never issued or was already used', async () => {
      const { state, cookie } = await login();

      await exchange('never-issued', cookie).expect(400);
      expect(exchanges()).toBe(0);

      await exchange(state, cookie).expect(200);
      await exchange(state, cookie).expect(400);
      expect(exchanges()).toBe(1);
    });

    const hubFailure = (status?: number, error?: string) =>
      throwError(() =>
        Object.assign(new Error('Request failed'), {
          config: { headers: { Authorization: BASIC } },
          response: status ? { status, data: { error } } : undefined,
        }),
      );

    it.each([
      ['aurora-hub', 'invalid_grant', () => hubFailure(400, 'invalid_grant'), 400],
      ['aurora-hub', 'invalid_client', () => hubFailure(401, 'invalid_client'), 401],
      ['aurora-hub', 'invalid_client', () => hubFailure(400, 'unauthorized_client'), 401],
      ['aurora-hub', 'session_unavailable', () => hubFailure(429), 503],
      ['aurora-hub', 'session_unavailable', () => hubFailure(502), 503],
      ['aurora-hub', 'session_unavailable', () => hubFailure(), 503],
      ['local-provider', 'invalid_grant', () => new InvalidGrantError(), 400],
      ['local-provider', 'invalid_client', () => new InvalidClientError(), 401],
      ['local-provider', 'session_unavailable', () => new Error('database gone'), 503],
    ])(
      'opens no session when the issuer of %s fails: %s',
      async (strategy, error, failure, status) => {
        env.OAUTH_STRATEGY = strategy;
        if (strategy === 'aurora-hub') httpService.post.mockReturnValue(failure());
        else createTokenHandler.main.mockRejectedValue(failure());
        const { state, cookie } = await login();

        const res = await exchange(state, cookie).expect(status);

        expect(res.body).toMatchObject({ statusCode: status, error });
        expect(JSON.stringify(res.body)).not.toContain(BASIC);
        expect(cookiesOf(res)).toEqual([]);
        expect(sessions.open).not.toHaveBeenCalled();
        expect(sessions.end).not.toHaveBeenCalled();
      },
    );

    it('opens no session with OAUTH_STRATEGY=none', async () => {
      env.OAUTH_STRATEGY = 'none';

      const res = await exchange('any', `${LOGIN_COOKIE}=any`).expect(503);

      expect(res.body).toMatchObject({ error: 'browser_session_disabled' });
      expect(exchanges()).toBe(0);
    });
  });

  const asFrontend = (req: request.Test) =>
    req
      .set('Cookie', `${SESSION_COOKIE}=the-session`)
      .set('X-Aurora-Session', 'anything')
      .set('Origin', ALLOWED_ORIGIN);

  const resolved = () => ({
    kind: 'resolved',
    session: {
      accessToken: ACCESS_TOKEN,
      accountId: ACCOUNT_ID,
      actorAccountId: null,
      identityKey: 'the-identity-key',
      expiresAt: EXPIRES_AT,
    },
  });

  describe('GET /auth/session', () => {
    const state = () => http().get('/auth/session');

    beforeEach(() => {
      sessions.resolve.mockResolvedValue(resolved());
    });

    it('answers the state of a live session, whatever the header holds, and no token', async () => {
      const res = await asFrontend(state()).expect(200);

      expect(res.body).toEqual(AUTHENTICATED);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(cookiesOf(res)).toEqual([]);
      expect(JSON.stringify([res.headers, res.body])).not.toContain(ACCESS_TOKEN);
      expect(sessions.resolve).toHaveBeenCalledWith('the-session', expect.anything());
    });

    it('accepts a read without an Origin header', async () => {
      await state()
        .set('Cookie', `${SESSION_COOKIE}=the-session`)
        .set('X-Aurora-Session', 'anything')
        .expect(200);
    });

    it('answers 200 without a session', async () => {
      const res = await state().set('X-Aurora-Session', 'anything').expect(200);

      expect(res.body).toEqual(ANONYMOUS);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(sessions.resolve).not.toHaveBeenCalled();
    });

    it.each([
      [true, [DELETED_SESSION_COOKIE]],
      [false, []],
    ])('answers 200 for an ended session (ended now: %s)', async (endedNow, deletedCookie) => {
      sessions.resolve.mockResolvedValue({ kind: 'ended', endedNow });

      const res = await asFrontend(state()).expect(200);

      expect(res.body).toEqual(ANONYMOUS);
      expect(cookiesOf(res)).toEqual(deletedCookie);
    });

    it('does not report a session as ended when its issuer is not available', async () => {
      sessions.resolve.mockResolvedValue({ kind: 'unavailable' });

      const res = await asFrontend(state()).expect(503);

      expect(res.body).toMatchObject({ statusCode: 503, error: 'session_unavailable' });
      expect(cookiesOf(res)).toEqual([]);
    });

    it('ignores the cookie with OAUTH_STRATEGY=none', async () => {
      env.OAUTH_STRATEGY = 'none';

      const res = await asFrontend(state()).expect(200);

      expect(res.body).toEqual(ANONYMOUS);
      expect(sessions.resolve).not.toHaveBeenCalled();
    });

    it('refuses a request that does not prove its origin, before the session is read', async () => {
      await state().set('Cookie', `${SESSION_COOKIE}=the-session`).expect(403);
      await asFrontend(state()).set('Origin', 'https://evil.test').expect(403);

      expect(sessions.resolve).not.toHaveBeenCalled();
    });
  });

  describe('POST /auth/logout', () => {
    const logout = () => http().post('/auth/logout');

    it('ends the session of the cookie and deletes the cookie', async () => {
      const res = await asFrontend(logout()).expect(200);

      expect(res.body).toEqual({ ok: true });
      expect(sessions.end).toHaveBeenCalledWith('the-session');
      expect(cookiesOf(res)).toEqual([DELETED_SESSION_COOKIE]);
      expect(res.headers['cache-control']).toBe('no-store');
    });

    it('ignores a token in the body and succeeds with no session, with no revocation', async () => {
      env.OAUTH_STRATEGY = 'aurora-hub';

      const res = await logout()
        .set('X-Aurora-Session', 'anything')
        .send({ refreshToken: 'a-token-of-the-caller' })
        .expect(200);

      expect(res.body).toEqual({ ok: true });
      expect(sessions.end).not.toHaveBeenCalled();
      expect(httpService.post).not.toHaveBeenCalled();
      expect(revokeTokenHandler.main).not.toHaveBeenCalled();
    });

    it('ignores the cookie with OAUTH_STRATEGY=none', async () => {
      env.OAUTH_STRATEGY = 'none';

      await asFrontend(logout()).expect(200);

      expect(sessions.end).not.toHaveBeenCalled();
    });

    it('refuses a request that does not prove its origin, and keeps the session', async () => {
      await logout().set('Cookie', `${SESSION_COOKIE}=the-session`).expect(403);
      await asFrontend(logout()).set('Origin', 'https://evil.test').expect(403);

      expect(sessions.end).not.toHaveBeenCalled();
    });
  });

  describe('GET /auth/logout', () => {
    const logoutLocation = async () =>
      (await http().get('/auth/logout').expect(302)).headers.location;

    it('goes to the logout of the hub and comes back to the satellite', async () => {
      env.OAUTH_STRATEGY = 'aurora-hub';

      const location = await logoutLocation();

      expect(location.startsWith('https://hub.test/api/o-auth/logout?')).toBe(true);
      expect(Object.fromEntries(new URL(location).searchParams)).toEqual({
        client_id: 'aurora',
        post_logout_redirect_uri: 'https://satellite.test/signed-out',
        state: expect.stringMatching(/.{16,}/),
      });
    });

    it('stays on the same backend in local mode, with the frontend of the registered redirect', async () => {
      delete env.OAUTH_HUB_SERVER_URL;

      const location = await logoutLocation();

      expect(location.startsWith('/api/o-auth/logout?')).toBe(true);
      expect(
        new URL(location, 'https://backend.test').searchParams.get('post_logout_redirect_uri'),
      ).toBe('https://erp.test/signed-out');
    });
  });

  describe('/auth/impersonation', () => {
    const TARGET_ID = '9f2b6c1e-1d34-4a6b-8b7e-2f9a5c0d7e11';
    const IMPERSONATION_TOKEN = jwt({ sub: TARGET_ID, act: { sub: ACCOUNT_ID } });
    const IMPERSONATING = {
      accountId: TARGET_ID,
      actorAccountId: ACCOUNT_ID,
      identityKey: 'the-impersonation-key',
      expiresAt: EXPIRES_AT,
    };
    const OPERATOR = {
      accountId: ACCOUNT_ID,
      actorAccountId: null,
      identityKey: 'the-restored-key',
      expiresAt: EXPIRES_AT,
    };
    const stateOf = (identity: typeof IMPERSONATING | typeof OPERATOR) => ({
      isAuthenticated: true,
      ...identity,
      expiresAt: EXPIRES_AT.toISOString(),
    });

    const start = (body: object = { targetAccountId: TARGET_ID }) =>
      asFrontend(http().post('/auth/impersonation').send(body));
    const stop = () => asFrontend(http().delete('/auth/impersonation'));

    beforeEach(() => {
      principal = {
        id: ACCOUNT_ID,
        impersonatedBy: null,
        audience: 'aurora',
        dPermissions: { all: ['oAuth.credential.impersonalize'] },
      };
      impersonateHandler.main.mockReset().mockResolvedValue({
        accessToken: IMPERSONATION_TOKEN,
        tokenType: 'Bearer',
        expiresIn: 900,
      });
      sessions.startImpersonation.mockReset().mockResolvedValue(IMPERSONATING);
      sessions.endImpersonation.mockReset().mockResolvedValue(OPERATOR);
    });

    it('starts through the impersonation flow with the principal of the session and answers the state, with no token', async () => {
      const res = await start().set('User-Agent', 'vitest').expect(200);

      expect(res.body).toEqual(stateOf(IMPERSONATING));
      expect(res.headers['cache-control']).toBe('no-store');
      expect(JSON.stringify([res.headers, res.body])).not.toContain(IMPERSONATION_TOKEN);
      expect(impersonateHandler.main).toHaveBeenCalledWith({
        targetAccountId: TARGET_ID,
        requesterAccountId: ACCOUNT_ID,
        requesterImpersonatedBy: null,
        requesterAudience: 'aurora',
        ipAddress: expect.any(String),
        userAgent: 'vitest',
      });
      expect(sessions.startImpersonation).toHaveBeenCalledWith('the-session', 'anything', {
        accountId: TARGET_ID,
        accessToken: IMPERSONATION_TOKEN,
        expiresIn: 900,
      });
    });

    it('hands the actor of an impersonated principal to the flow, which vetoes a chain', async () => {
      const actorId = '3c9d1f2a-7b4e-4c1a-9e2d-5a6b7c8d9e0f';
      principal.impersonatedBy = actorId;

      await start();

      expect(impersonateHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({ requesterImpersonatedBy: actorId }),
      );
    });

    it('requires the impersonation permission', async () => {
      principal.dPermissions = { all: [] };

      await start().expect(403);

      expect(impersonateHandler.main).not.toHaveBeenCalled();
    });

    it('keeps the refusal of the flow, translation key included, and leaves the session', async () => {
      impersonateHandler.main.mockRejectedValue(new ImpersonationTargetPrivilegedError());

      const res = await start().expect(403);

      expect(res.body).toMatchObject({
        statusCode: 403,
        translation: expect.stringMatching(/^navigation\.Impersonation\.Errors\./),
      });
      expect(sessions.startImpersonation).not.toHaveBeenCalled();
    });

    it.each([{}, { targetAccountId: 'not-a-uuid' }])(
      'answers 400 for the body %j',
      async (body) => {
        await start(body).expect(400);

        expect(impersonateHandler.main).not.toHaveBeenCalled();
      },
    );

    it('revokes the token it cannot store and answers 409', async () => {
      sessions.startImpersonation.mockResolvedValue(null);

      const res = await start().expect(409);

      expect(res.body).toMatchObject({ statusCode: 409, error: 'session_identity_changed' });
      expect(revokeTokenHandler.main).toHaveBeenCalledWith(
        expect.objectContaining({ token: IMPERSONATION_TOKEN, tokenTypeHint: 'access_token' }),
      );
      expect(JSON.stringify(res.body)).not.toContain(IMPERSONATION_TOKEN);
    });

    it('ends the impersonation and answers the state of the operator', async () => {
      // The impersonated account holds no permission to impersonate.
      principal.dPermissions = { all: [] };

      const res = await stop().expect(200);

      expect(res.body).toEqual(stateOf(OPERATOR));
      expect(res.headers['cache-control']).toBe('no-store');
      expect(sessions.endImpersonation).toHaveBeenCalledWith('the-session', 'anything');
    });

    it('answers 409 to a stop of a session under another identity', async () => {
      sessions.endImpersonation.mockResolvedValue(null);

      await stop().expect(409);
    });

    it.each([
      ['start', () => start().set('Authorization', 'Bearer of-somebody')],
      ['stop', () => stop().set('Authorization', 'Bearer of-somebody')],
      [
        'start without a cookie',
        () => http().post('/auth/impersonation').send({ targetAccountId: TARGET_ID }),
      ],
    ])('refuses a %s that the session cookie did not authenticate', async (_case, send) => {
      await send().expect(403);

      expect(impersonateHandler.main).not.toHaveBeenCalled();
      expect(sessions.endImpersonation).not.toHaveBeenCalled();
    });

    it.each([
      ['start', () => start()],
      ['stop', () => stop()],
    ])('refuses a %s with OAUTH_STRATEGY=none', async (_case, send) => {
      env.OAUTH_STRATEGY = 'none';

      const res = await send().expect(503);

      expect(res.body).toMatchObject({ error: 'browser_session_disabled' });
      expect(impersonateHandler.main).not.toHaveBeenCalled();
      expect(sessions.endImpersonation).not.toHaveBeenCalled();
    });
  });

  it('reports the operator behind an impersonation in the session state', async () => {
    sessions.resolve.mockResolvedValue({
      kind: 'resolved',
      session: { ...resolved().session, accountId: 'target', actorAccountId: ACCOUNT_ID },
    });

    const res = await asFrontend(http().get('/auth/session')).expect(200);

    expect(res.body).toEqual({ ...AUTHENTICATED, accountId: 'target', actorAccountId: ACCOUNT_ID });
  });
});
