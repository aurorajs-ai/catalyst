/**
 * The guard with a cookie session, over the real chain: passport strategy, `LocalProviderAdapter`,
 * extractor, `typ` reader and a JWT signed by the real signer. Only the session store, the
 * access-token row and the account are faked.
 */
import { RequestContext } from '@aurorajs.dev/core-back';
import {
  ConflictException,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Mock } from 'vitest';
import { InvalidTokenError } from '../../domain/errors/index.js';
import {
  AUTHENTICATION_STRATEGY,
  BROWSER_SESSION_RESOLVER,
  type BrowserSessionResolution,
} from '../../domain/ports/index.js';
import { AccessTokenLivenessService } from '../strategies/access-token-liveness.service.js';
import { AudienceConfinementService } from '../strategies/audience-confinement.service.js';
import { JwtPassportStrategy } from '../strategies/jwt-passport.strategy.js';
import { JwtSignerAdapter } from '../strategies/local-provider/jwt-signer.adapter.js';
import { LocalProviderAdapter } from '../strategies/local-provider/local-provider.adapter.js';
import { AuthenticationJwtGuard } from './authentication-jwt.guard.js';
import { BearerOnly } from './bearer-only.decorator.js';

const ORIGIN = 'https://app.example.com';
const KEY = 'identity-key-of-the-session';
const COOKIE = '__Host-Http-aurora-session-aurora=the-cookie-value';
const EXPIRED_COOKIE = '__Host-Http-aurora-session-aurora=; Path=/';

class OpenController {
  handler(): void {}
}

@BearerOnly()
class BearerOnlyController {
  handler(): void {}
}

interface FakeRequest {
  headers: Record<string, string>;
  res: { append: Mock };
  originalUrl: string;
  user?: { id: string };
}

interface FakeResponse {
  setHeader: Mock;
  removeHeader: Mock;
}

const httpContext = (
  req: FakeRequest,
  res: FakeResponse = { setHeader: vi.fn(), removeHeader: vi.fn() },
  controller: new () => { handler(): void } = OpenController,
): ExecutionContext =>
  ({
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
    getClass: () => controller,
    getHandler: () => controller.prototype.handler,
  }) as unknown as ExecutionContext;

const graphqlContext = (req: FakeRequest): ExecutionContext => {
  const args = [null, null, { req }, null];
  return {
    getType: () => 'graphql',
    switchToHttp: () => ({ getRequest: () => ({}), getResponse: () => undefined }),
    getArgs: () => args,
    getArgByIndex: (index: number) => args[index],
    getClass: () => OpenController,
    getHandler: () => OpenController.prototype.handler,
  } as unknown as ExecutionContext;
};

const cookieRequest = (headers: Record<string, string> = {}): FakeRequest => ({
  headers: { cookie: COOKIE, 'x-aurora-session': KEY, ...headers },
  res: { append: vi.fn() },
  originalUrl: '/graphql',
});

const rejectionOf = async (verdict: unknown): Promise<HttpException> => {
  try {
    await verdict;
  } catch (error) {
    return error as HttpException;
  }
  throw new Error('The guard did not reject');
};

describe('AuthenticationJwtGuard — browser session', () => {
  const accountId = randomUUID();
  const env: Record<string, string | undefined> = {};
  const liveTokens = new Set<string>();
  const resolver = { hasSessionCookie: vi.fn(), resolve: vi.fn() };
  const liveness = { assertLive: vi.fn() };
  let keysDir: string;
  let module: TestingModule;
  let signer: JwtSignerAdapter;

  const buildModule = () =>
    Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
      providers: [
        AuthenticationJwtGuard,
        JwtPassportStrategy,
        LocalProviderAdapter,
        JwtSignerAdapter,
        AudienceConfinementService,
        { provide: AUTHENTICATION_STRATEGY, useExisting: LocalProviderAdapter },
        { provide: AccessTokenLivenessService, useValue: liveness },
        { provide: BROWSER_SESSION_RESOLVER, useValue: resolver },
        {
          provide: ConfigService,
          useValue: { get: (key: string, or?: unknown) => env[key] ?? or },
        },
      ],
    }).compile();

  /** A signed access token; it is live while its id is in `liveTokens`. */
  const sign = async (live = true): Promise<string> => {
    const jti = randomUUID();
    if (live) liveTokens.add(jti);
    return (await signer.signAccess({ sub: accountId, jti, clientId: 'aurora' })).token;
  };

  const resolved = (accessToken: string, identityKey = KEY): BrowserSessionResolution => ({
    kind: 'resolved',
    session: { accessToken, accountId, identityKey },
  });

  const run = <T>(fn: () => T): T =>
    RequestContext.run(
      { correlationId: 'c', actor: null, impersonatedBy: null, tenants: [] },
      fn,
    ) as T;

  const activate = (context: ExecutionContext, guard = module.get(AuthenticationJwtGuard)) =>
    run(async () => guard.canActivate(context));

  beforeAll(async () => {
    keysDir = mkdtempSync(join(tmpdir(), 'guard-session-'));
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    writeFileSync(join(keysDir, 'public.pem'), publicKey);
    writeFileSync(join(keysDir, 'private.pem'), privateKey);
    Object.assign(env, {
      OAUTH_STRATEGY: 'local-provider',
      OAUTH_PUBLIC_KEY_PATH: join(keysDir, 'public.pem'),
      OAUTH_PRIVATE_KEY_PATH: join(keysDir, 'private.pem'),
    });
    module = await buildModule();
    await module.init();
    signer = module.get(JwtSignerAdapter);
  });

  beforeEach(() => {
    env.APP_CORS_ORIGIN = `https://other.example.com, ${ORIGIN}`;
    env.OAUTH_STRATEGY = 'local-provider';
    liveTokens.clear();
    resolver.hasSessionCookie.mockReset().mockImplementation((req) => Boolean(req.headers.cookie));
    resolver.resolve.mockReset();
    liveness.assertLive.mockReset().mockImplementation(async (jti: string, sub: string) => {
      if (!liveTokens.has(jti)) throw new InvalidTokenError('The access token is revoked.');
      return { id: sub, isActive: true, dPermissions: { all: [] }, dTenants: [] };
    });
  });

  afterAll(async () => {
    await module.close();
    rmSync(keysDir, { recursive: true, force: true });
  });

  it('authenticates with the token of the session and leaves the headers as sent', async () => {
    resolver.resolve.mockResolvedValue(resolved(await sign()));
    const req = cookieRequest({ origin: ORIGIN });
    const sent = { ...req.headers };

    await expect(activate(httpContext(req))).resolves.toBe(true);

    expect(req.user?.id).toBe(accountId);
    expect(req.headers).toEqual(sent);
  });

  describe('the Authorization header', () => {
    it('wins over the cookie, with no custom header and no origin check', async () => {
      const token = await sign();
      const req = cookieRequest({
        authorization: `Bearer ${token}`,
        origin: 'https://evil.example.com',
      });
      delete req.headers['x-aurora-session'];

      await expect(activate(httpContext(req))).resolves.toBe(true);

      expect(resolver.resolve).not.toHaveBeenCalled();
    });

    it.each(['Bearer not-a-token', 'Basic abc', ''])(
      'answers 401 for %j although the cookie names a live session',
      async (authorization) => {
        resolver.resolve.mockResolvedValue(resolved(await sign()));

        const rejection = await rejectionOf(
          activate(httpContext(cookieRequest({ authorization }))),
        );

        expect(rejection).toBeInstanceOf(UnauthorizedException);
        expect(resolver.resolve).not.toHaveBeenCalled();
      },
    );

    it('is refused once, with no second resolution', async () => {
      const req = cookieRequest({ authorization: `Bearer ${await sign(false)}` });

      await rejectionOf(activate(httpContext(req)));

      expect(liveness.assertLive).toHaveBeenCalledTimes(1);
      expect(resolver.resolve).not.toHaveBeenCalled();
    });
  });

  describe('forged requests', () => {
    let warn: Mock;

    beforeEach(() => {
      warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined) as Mock;
    });

    const refused = async (req: FakeRequest): Promise<string> => {
      const rejection = await rejectionOf(activate(httpContext(req)));

      expect(rejection).toBeInstanceOf(ForbiddenException);
      expect(rejection.getResponse()).toMatchObject({ statusCode: 403, error: 'Forbidden' });
      expect(resolver.resolve).not.toHaveBeenCalled();
      const log = warn.mock.calls.flat().join(' ');
      expect(log).not.toContain('the-cookie-value');
      expect(log).not.toContain(KEY);
      return log;
    };

    it('answers 403 without the custom header', async () => {
      const req = cookieRequest();
      delete req.headers['x-aurora-session'];

      expect(await refused(req)).toContain('X-Aurora-Session');
    });

    it('answers 403 for an origin that APP_CORS_ORIGIN does not list', async () => {
      expect(await refused(cookieRequest({ origin: 'https://evil.example.com' }))).toContain(
        'APP_CORS_ORIGIN',
      );
    });

    it('answers 403 for any origin when APP_CORS_ORIGIN is not set', async () => {
      delete env.APP_CORS_ORIGIN;

      expect(await refused(cookieRequest({ origin: ORIGIN }))).toContain('APP_CORS_ORIGIN');
    });

    it('does not refuse a read without an Origin header', async () => {
      resolver.resolve.mockResolvedValue(resolved(await sign()));

      await expect(activate(httpContext(cookieRequest()))).resolves.toBe(true);
    });

    it('answers a request with no cookie and no header as before', async () => {
      const req = cookieRequest();
      delete req.headers.cookie;
      delete req.headers['x-aurora-session'];

      const rejection = await rejectionOf(activate(httpContext(req)));

      expect(rejection.getResponse()).toEqual({
        statusCode: 401,
        error: 'invalid_token',
        error_description: 'The access token is missing or invalid.',
      });
      expect(resolver.resolve).not.toHaveBeenCalled();
    });
  });

  it.each(['another-identity-key', `${KEY.slice(0, -1)}X`, ''])(
    'answers 409 when the client holds the key %j',
    async (presented) => {
      resolver.resolve.mockResolvedValue(resolved(await sign()));

      const rejection = await rejectionOf(
        activate(httpContext(cookieRequest({ 'x-aurora-session': presented }))),
      );

      expect(rejection).toBeInstanceOf(ConflictException);
      expect(rejection.getResponse()).toMatchObject({
        statusCode: 409,
        error: 'session_identity_changed',
      });
      expect(liveness.assertLive).not.toHaveBeenCalled();
    },
  );

  describe('a session that does not resolve', () => {
    it('answers 401 invalid_token and deletes the cookie of a session that ended', async () => {
      resolver.resolve.mockResolvedValue({ kind: 'ended', expiredCookie: EXPIRED_COOKIE });
      const req = cookieRequest();
      const res = { setHeader: vi.fn(), removeHeader: vi.fn() };

      const rejection = await rejectionOf(activate(httpContext(req, res)));

      expect(rejection).toBeInstanceOf(UnauthorizedException);
      expect(rejection.getResponse()).toMatchObject({ statusCode: 401, error: 'invalid_token' });
      expect(req.res.append).toHaveBeenCalledExactlyOnceWith('Set-Cookie', EXPIRED_COOKIE);
      expect(res.setHeader).toHaveBeenCalledWith(
        'WWW-Authenticate',
        'Bearer error="invalid_token"',
      );
    });

    it('keeps the cookie when the resolution gives none to write', async () => {
      resolver.resolve.mockResolvedValue({ kind: 'ended', expiredCookie: null });
      const req = cookieRequest();

      await rejectionOf(activate(httpContext(req)));

      expect(req.res.append).not.toHaveBeenCalled();
    });

    it('answers 503 session_unavailable and keeps the cookie', async () => {
      resolver.resolve.mockResolvedValue({ kind: 'unavailable' });
      const req = cookieRequest();

      const rejection = await rejectionOf(activate(httpContext(req)));

      expect(rejection).toBeInstanceOf(ServiceUnavailableException);
      expect(rejection.getResponse()).toMatchObject({
        statusCode: 503,
        error: 'session_unavailable',
      });
      expect(req.res.append).not.toHaveBeenCalled();
    });
  });

  describe('one resolution per request', () => {
    /** Each module of the application holds its own guard instance. */
    const rootFields = async (req: FakeRequest) => {
      const otherModule = await buildModule();
      const guards = [
        module.get(AuthenticationJwtGuard),
        otherModule.get(AuthenticationJwtGuard),
        module.get(AuthenticationJwtGuard),
      ];
      return Promise.allSettled(guards.map((guard) => activate(graphqlContext(req), guard)));
    };

    it('resolves once for several root fields', async () => {
      resolver.resolve.mockResolvedValue(resolved(await sign()));

      const verdicts = await rootFields(cookieRequest());

      expect(verdicts.map((verdict) => verdict.status)).toEqual(Array(3).fill('fulfilled'));
      expect(resolver.resolve).toHaveBeenCalledTimes(1);
    });

    it('resolves and deletes the cookie once when the session ended', async () => {
      resolver.resolve.mockResolvedValue({ kind: 'ended', expiredCookie: EXPIRED_COOKIE });
      const req = cookieRequest();

      const verdicts = await rootFields(req);

      expect(verdicts.map((verdict) => verdict.status)).toEqual(Array(3).fill('rejected'));
      expect(resolver.resolve).toHaveBeenCalledTimes(1);
      expect(req.res.append).toHaveBeenCalledTimes(1);
    });

    it('resolves once more, for all the fields, after a parallel rotation', async () => {
      resolver.resolve
        .mockResolvedValueOnce(resolved(await sign(false)))
        .mockResolvedValue(resolved(await sign()));

      const verdicts = await rootFields(cookieRequest());

      expect(verdicts.map((verdict) => verdict.status)).toEqual(Array(3).fill('fulfilled'));
      expect(resolver.resolve).toHaveBeenCalledTimes(2);
    });
  });

  describe('a refused session token', () => {
    it('passes with the rotated token and drops the challenge of the first refusal', async () => {
      resolver.resolve
        .mockResolvedValueOnce(resolved(await sign(false)))
        .mockResolvedValue(resolved(await sign()));
      const res = { setHeader: vi.fn(), removeHeader: vi.fn() };

      await expect(activate(httpContext(cookieRequest(), res))).resolves.toBe(true);

      expect(res.removeHeader).toHaveBeenCalledWith('WWW-Authenticate');
    });

    it('answers 401 without validating again when the token did not change', async () => {
      resolver.resolve.mockResolvedValue(resolved(await sign(false)));

      const rejection = await rejectionOf(activate(httpContext(cookieRequest())));

      expect(rejection).toBeInstanceOf(UnauthorizedException);
      expect(resolver.resolve).toHaveBeenCalledTimes(2);
      expect(liveness.assertLive).toHaveBeenCalledTimes(1);
    });

    it('tells the second resolution which token was refused', async () => {
      const refused = await sign(false);
      resolver.resolve
        .mockResolvedValueOnce(resolved(refused))
        .mockResolvedValue(resolved(await sign()));
      const req = cookieRequest();

      await activate(httpContext(req));

      expect(resolver.resolve.mock.calls).toEqual([
        [req, undefined],
        [req, refused],
      ]);
    });

    it('is resolved only one more time', async () => {
      resolver.resolve
        .mockResolvedValueOnce(resolved(await sign(false)))
        .mockResolvedValue(resolved(await sign(false)));

      await rejectionOf(activate(httpContext(cookieRequest())));

      expect(resolver.resolve).toHaveBeenCalledTimes(2);
    });

    it('answers 409 when the identity changed between the two resolutions', async () => {
      resolver.resolve
        .mockResolvedValueOnce(resolved(await sign(false)))
        .mockResolvedValue(resolved(await sign(), 'key-after-the-impersonation'));
      const res = { setHeader: vi.fn(), removeHeader: vi.fn() };

      const rejection = await rejectionOf(activate(httpContext(cookieRequest(), res)));

      expect(rejection).toBeInstanceOf(ConflictException);
      expect(res.removeHeader).toHaveBeenCalledWith('WWW-Authenticate');
    });
  });

  it('ignores the cookie with OAUTH_STRATEGY=none', async () => {
    env.OAUTH_STRATEGY = 'none';
    const req = cookieRequest();

    await expect(activate(httpContext(req))).resolves.toBe(true);

    expect(req.user?.id).toBe('anonymous');
    expect(resolver.hasSessionCookie).not.toHaveBeenCalled();
    expect(resolver.resolve).not.toHaveBeenCalled();
  });

  it('gives a bearer-only route the answer of a request with no credential', async () => {
    resolver.resolve.mockResolvedValue(resolved(await sign()));

    const rejection = await rejectionOf(
      activate(httpContext(cookieRequest(), undefined, BearerOnlyController)),
    );

    expect(rejection.getResponse()).toEqual({
      statusCode: 401,
      error: 'invalid_token',
      error_description: 'The access token is missing or invalid.',
    });
    expect(resolver.resolve).not.toHaveBeenCalled();
  });
});
