/**
 * Unit tests for OAuthSessionController and its exported parsing helpers.
 *
 * `resolveAccessToken` is the most attack-exposed parsing in the session flow: it
 * determines which token (if any) the caller presented, and its output is passed
 * directly to JWT verification. Every parsing path is exercised below.
 *
 * Controller-level tests use a mock `res` object (spies for setHeader / status / send)
 * to assert that Cache-Control: no-store AND Pragma: no-cache headers are always emitted
 * explicitly — because @Res() without passthrough: true causes NestJS to skip route-level
 * @Header() metadata. The controller must call res.setHeader() for each header.
 *
 * The controller is instantiated directly (not via TestingModule) with mocked
 * dependencies, so this unit test does not need to wire the guard chain's own
 * dependencies (ConfigService, CACHE_MANAGER, …).
 */
import type { OAuthHubSessionService } from '@app/o-auth/flows/index.js';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import type { Mocked } from 'vitest';
import { OAuthSessionController, resolveAccessToken } from './o-auth-session.controller.js';

// ---------------------------------------------------------------------------
// Controller-level tests: Origin check, live non-impersonated token, row-backed cookie
// ---------------------------------------------------------------------------

const ALLOWED_ORIGIN = 'https://app.example.com';
const ACCOUNT_ID = 'account-uuid';
const TOKEN_ID = 'jti-uuid';
const SESSION_ID = 'session-row-uuid';
const SESSION_EXPIRES_AT = new Date('2030-01-01T08:00:00.000Z');

describe('OAuthSessionController', () => {
  let controller: OAuthSessionController;
  let mockSessionService: Mocked<
    Pick<
      OAuthHubSessionService,
      'verifyAccessToken' | 'isAccessTokenLive' | 'createSession' | 'createSessionCookie'
    >
  >;
  let allowlist: string | undefined;

  const makeRes = (): Mocked<Pick<Response, 'setHeader' | 'status' | 'send'>> => {
    const res = {
      setHeader: vi.fn(),
      status: vi.fn(),
      send: vi.fn(),
    };
    // res.status(204) must return an object with .send() — chain mock
    res.status.mockReturnValue(res);
    return res;
  };

  const makeReq = (origin: string | undefined): Request =>
    ({
      headers: origin === undefined ? {} : { origin },
      protocol: 'https',
      get: (name: string) => (name.toLowerCase() === 'host' ? 'api.example.com' : undefined),
    }) as unknown as Request;

  beforeEach(() => {
    allowlist = ALLOWED_ORIGIN;
    mockSessionService = {
      verifyAccessToken: vi
        .fn()
        .mockReturnValue({
          jti: TOKEN_ID,
          accountId: ACCOUNT_ID,
          clientId: 'aurora',
          actorId: null,
        }),
      isAccessTokenLive: vi.fn().mockResolvedValue(true),
      createSession: vi
        .fn()
        .mockResolvedValue({ sessionId: SESSION_ID, expiresAt: SESSION_EXPIRES_AT }),
      createSessionCookie: vi.fn(),
    };
    const configService = {
      get: vi.fn((key: string) => (key === 'APP_CORS_ORIGIN' ? allowlist : undefined)),
    };

    controller = new OAuthSessionController(
      mockSessionService as unknown as OAuthHubSessionService,
      configService as unknown as ConfigService,
    );
  });

  it('sets Cache-Control: no-store and Pragma: no-cache before the 204 response', async () => {
    const res = makeRes();

    await controller.establish(
      { access_token: 'valid.jwt.token' },
      undefined,
      makeReq(ALLOWED_ORIGIN),
      res as unknown as Response,
    );

    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.setHeader).toHaveBeenCalledWith('Pragma', 'no-cache');
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalled();
  });

  it('sets Cache-Control: no-store and Pragma: no-cache when token is from the Authorization header', async () => {
    const res = makeRes();

    await controller.establish(
      {},
      'Bearer valid.jwt.token',
      makeReq(ALLOWED_ORIGIN),
      res as unknown as Response,
    );

    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.setHeader).toHaveBeenCalledWith('Pragma', 'no-cache');
    expect(res.status).toHaveBeenCalledWith(204);
  });

  it('inserts the session row and signs the cookie with that row id', async () => {
    const res = makeRes();

    await controller.establish(
      { access_token: 'valid.jwt.token' },
      undefined,
      makeReq(ALLOWED_ORIGIN),
      res as unknown as Response,
    );

    expect(mockSessionService.isAccessTokenLive).toHaveBeenCalledWith(TOKEN_ID, ACCOUNT_ID);
    expect(mockSessionService.createSession).toHaveBeenCalledWith(ACCOUNT_ID);
    expect(mockSessionService.createSessionCookie).toHaveBeenCalledWith(
      res,
      SESSION_ID,
      ACCOUNT_ID,
      SESSION_EXPIRES_AT,
    );
  });

  describe('Origin check', () => {
    it.each([
      ['a foreign origin', 'https://evil.example'],
      ['a missing origin', undefined],
    ])('rejects %s with 403 and writes no row and no cookie', async (_label, origin) => {
      const res = makeRes();

      await expect(
        controller.establish(
          { access_token: 'valid.jwt.token' },
          undefined,
          makeReq(origin),
          res as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(mockSessionService.createSession).not.toHaveBeenCalled();
      expect(mockSessionService.createSessionCookie).not.toHaveBeenCalled();
      expect(res.send).not.toHaveBeenCalled();
    });

    it('shapes the 403 as an OAuth error body with error and error_description', async () => {
      await expect(
        controller.establish(
          { access_token: 'valid.jwt.token' },
          undefined,
          makeReq('https://evil.example'),
          makeRes() as unknown as Response,
        ),
      ).rejects.toMatchObject({
        response: {
          error: 'access_denied',
          statusCode: 403,
          error_description: expect.any(String),
        },
      });
    });

    it('allows only the own origin when APP_CORS_ORIGIN is unset', async () => {
      allowlist = undefined;

      await controller.establish(
        { access_token: 'valid.jwt.token' },
        undefined,
        makeReq('https://api.example.com'),
        makeRes() as unknown as Response,
      );
      expect(mockSessionService.createSession).toHaveBeenCalledTimes(1);

      await expect(
        controller.establish(
          { access_token: 'valid.jwt.token' },
          undefined,
          makeReq(ALLOWED_ORIGIN),
          makeRes() as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('checks the origin before looking at the token', async () => {
      await expect(
        controller.establish(
          {},
          undefined,
          makeReq('https://evil.example'),
          makeRes() as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('token requirements', () => {
    // One fixed text for every cause (unverifiable, impersonation, revoked row): it must not
    // reveal which token state failed.
    const INVALID_TOKEN_DESCRIPTION = 'The access token is missing or invalid.';

    it('rejects an impersonation token (carries act) with 401 invalid_token, no row, no cookie', async () => {
      mockSessionService.verifyAccessToken.mockReturnValue({
        jti: TOKEN_ID,
        accountId: ACCOUNT_ID,
        clientId: 'aurora',
        actorId: 'operator-uuid',
      });

      await expect(
        controller.establish(
          { access_token: 'impersonation.jwt.token' },
          undefined,
          makeReq(ALLOWED_ORIGIN),
          makeRes() as unknown as Response,
        ),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          error: 'invalid_token',
          statusCode: 401,
          error_description: INVALID_TOKEN_DESCRIPTION,
        }),
      });

      expect(mockSessionService.createSession).not.toHaveBeenCalled();
      expect(mockSessionService.createSessionCookie).not.toHaveBeenCalled();
    });

    it('rejects a token whose access row is revoked, missing or expired with 401 invalid_token', async () => {
      mockSessionService.isAccessTokenLive.mockResolvedValue(false);

      const attempt = controller.establish(
        { access_token: 'valid.jwt.token' },
        undefined,
        makeReq(ALLOWED_ORIGIN),
        makeRes() as unknown as Response,
      );

      await expect(attempt).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(attempt).rejects.toMatchObject({
        response: expect.objectContaining({
          error: 'invalid_token',
          statusCode: 401,
          error_description: INVALID_TOKEN_DESCRIPTION,
        }),
      });
      expect(mockSessionService.createSession).not.toHaveBeenCalled();
      expect(mockSessionService.createSessionCookie).not.toHaveBeenCalled();
    });

    it('rejects a token that fails verification with 401 invalid_token', async () => {
      mockSessionService.verifyAccessToken.mockReturnValue(null);

      await expect(
        controller.establish(
          { access_token: 'bad' },
          undefined,
          makeReq(ALLOWED_ORIGIN),
          makeRes() as unknown as Response,
        ),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          error: 'invalid_token',
          statusCode: 401,
          error_description: INVALID_TOKEN_DESCRIPTION,
        }),
      });
      expect(mockSessionService.isAccessTokenLive).not.toHaveBeenCalled();
    });

    it('rejects a request without a token with 401 missing_token', async () => {
      await expect(
        controller.establish(
          {},
          undefined,
          makeReq(ALLOWED_ORIGIN),
          makeRes() as unknown as Response,
        ),
      ).rejects.toMatchObject({
        response: expect.objectContaining({
          error: 'missing_token',
          statusCode: 401,
          error_description: 'The access token is missing.',
        }),
      });
    });
  });
});

// ---------------------------------------------------------------------------
// resolveAccessToken pure-function tests
// ---------------------------------------------------------------------------

describe('resolveAccessToken', () => {
  describe('body access_token (preferred source)', () => {
    it('returns the body token when access_token is a non-empty string', () => {
      expect(resolveAccessToken({ access_token: 'my-token' }, undefined)).toBe('my-token');
    });

    it('body takes precedence over the Authorization header', () => {
      // When both sources are present, body wins (D2: body is preferred).
      expect(resolveAccessToken({ access_token: 'body-token' }, 'Bearer header-token')).toBe(
        'body-token',
      );
    });

    it('falls through to the Authorization header when access_token is an empty string', () => {
      // An empty body token is treated as absent; the header is the fallback.
      expect(resolveAccessToken({ access_token: '' }, 'Bearer header-token')).toBe('header-token');
    });

    it('falls through to the Authorization header when access_token is not a string', () => {
      expect(resolveAccessToken({ access_token: 42 }, 'Bearer header-token')).toBe('header-token');
    });

    it('falls through to the Authorization header when access_token is absent from body', () => {
      expect(resolveAccessToken({}, 'Bearer fallback-token')).toBe('fallback-token');
    });
  });

  describe('Authorization Bearer header (fallback source)', () => {
    it('extracts the token from a well-formed Bearer header', () => {
      expect(resolveAccessToken({}, 'Bearer my-bearer-token')).toBe('my-bearer-token');
    });

    it('trims leading/trailing whitespace from the Bearer token', () => {
      // Some clients may add extra whitespace after "Bearer ".
      expect(resolveAccessToken({}, 'Bearer   spaced-token   ')).toBe('spaced-token');
    });

    it('returns null when Authorization header is missing entirely', () => {
      expect(resolveAccessToken({}, undefined)).toBeNull();
    });

    it('returns null when Authorization header does not start with "Bearer "', () => {
      expect(resolveAccessToken({}, 'Basic dXNlcjpwYXNz')).toBeNull();
    });

    it('returns null when the Bearer token part is empty (only "Bearer " with no value)', () => {
      // "Bearer " followed by only whitespace → empty token after trim → null.
      expect(resolveAccessToken({}, 'Bearer   ')).toBeNull();
    });

    it('returns null for a malformed header with no space after Bearer', () => {
      // Must start with exactly "Bearer " (with space) — "Bearer" alone does not match.
      expect(resolveAccessToken({}, 'Bearer')).toBeNull();
    });
  });

  describe('both sources absent', () => {
    it('returns null when body is empty and authorization is undefined', () => {
      expect(resolveAccessToken({}, undefined)).toBeNull();
    });

    it('returns null when body has unrelated keys and authorization is undefined', () => {
      expect(resolveAccessToken({ grant_type: 'authorization_code' }, undefined)).toBeNull();
    });
  });
});
