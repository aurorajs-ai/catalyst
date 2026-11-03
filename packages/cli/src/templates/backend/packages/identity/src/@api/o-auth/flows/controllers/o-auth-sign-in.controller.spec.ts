/**
 * Unit tests for OAuthSignInController (`POST /api/o-auth/sign-in`).
 *
 * The controller is instantiated directly with mocked collaborators: it is a transport, so what
 * matters here is the order of its checks (Origin first), what it forwards to the handler and the
 * response mechanics (cookie, 204, no-store). `@Res()` without passthrough bypasses route-level
 * `@Header()` metadata, so the cache headers must be set explicitly on `res`.
 */
import { OAuthHubSessionService, OAuthSignInHandler } from '@app/o-auth/flows/index.js';
import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { Mock, Mocked } from 'vitest';
import { OAuthSignInController } from './o-auth-sign-in.controller.js';

const ALLOWED_ORIGIN = 'https://app.example.com';
const ACCOUNT_ID = 'account-uuid';
const SESSION_ID = 'session-row-uuid';
const SESSION_EXPIRES_AT = new Date('2030-01-01T08:00:00.000Z');

describe('OAuthSignInController', () => {
  let controller: OAuthSignInController;
  let handler: { main: Mock };
  let sessionService: Mocked<Pick<OAuthHubSessionService, 'createSessionCookie'>>;
  let allowlist: string | undefined;

  const makeRes = (): Mocked<Pick<Response, 'setHeader' | 'status' | 'send' | 'json'>> => {
    const res = { setHeader: vi.fn(), status: vi.fn(), send: vi.fn(), json: vi.fn() };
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
    handler = {
      main: vi.fn().mockResolvedValue({
        kind: 'session',
        accountId: ACCOUNT_ID,
        sessionId: SESSION_ID,
        expiresAt: SESSION_EXPIRES_AT,
      }),
    };
    sessionService = { createSessionCookie: vi.fn() };
    const configService = {
      get: vi.fn((key: string) => (key === 'APP_CORS_ORIGIN' ? allowlist : undefined)),
    };

    controller = new OAuthSignInController(
      handler as unknown as OAuthSignInHandler,
      sessionService as unknown as OAuthHubSessionService,
      configService as unknown as ConfigService,
    );
  });

  describe('Origin check (anti login-CSRF)', () => {
    it('rejects a foreign Origin with 403 access_denied and never calls the handler', async () => {
      const res = makeRes();

      const rejection = controller.main(
        { username: 'u', password: 'p' },
        makeReq('https://evil.example'),
        res as unknown as Response,
      );

      await expect(rejection).rejects.toBeInstanceOf(ForbiddenException);
      await expect(rejection).rejects.toMatchObject({
        response: expect.objectContaining({ error: 'access_denied' }),
      });
      expect(handler.main).not.toHaveBeenCalled();
      expect(sessionService.createSessionCookie).not.toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('rejects a missing Origin with 403 and never calls the handler', async () => {
      const res = makeRes();

      await expect(
        controller.main(
          { username: 'u', password: 'p' },
          makeReq(undefined),
          res as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(handler.main).not.toHaveBeenCalled();
    });

    it('falls back to the backend own origin when APP_CORS_ORIGIN is unset', async () => {
      allowlist = undefined;
      const res = makeRes();

      await controller.main(
        { username: 'u', password: 'p' },
        makeReq('https://api.example.com'),
        res as unknown as Response,
      );
      expect(res.status).toHaveBeenCalledWith(204);

      await expect(
        controller.main(
          { username: 'u', password: 'p' },
          makeReq(ALLOWED_ORIGIN),
          makeRes() as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('successful sign-in', () => {
    it('forwards the credentials to the handler', async () => {
      await controller.main(
        { username: 'carlos', password: 'hunter2' },
        makeReq(ALLOWED_ORIGIN),
        makeRes() as unknown as Response,
      );

      expect(handler.main).toHaveBeenCalledWith({ username: 'carlos', password: 'hunter2' });
    });

    it('forwards undefined for non-string body fields so the handler can reject them', async () => {
      await controller.main(
        { username: 123, password: null },
        makeReq(ALLOWED_ORIGIN),
        makeRes() as unknown as Response,
      );

      expect(handler.main).toHaveBeenCalledWith({ username: undefined, password: undefined });
    });

    it('signs the hub_session cookie with the session row id and the stored expiry', async () => {
      const res = makeRes();

      await controller.main(
        { username: 'u', password: 'p' },
        makeReq(ALLOWED_ORIGIN),
        res as unknown as Response,
      );

      expect(sessionService.createSessionCookie).toHaveBeenCalledWith(
        res,
        SESSION_ID,
        ACCOUNT_ID,
        SESSION_EXPIRES_AT,
      );
    });

    it('answers 204 with Cache-Control: no-store and Pragma: no-cache and no body', async () => {
      const res = makeRes();

      await controller.main(
        { username: 'u', password: 'p' },
        makeReq(ALLOWED_ORIGIN),
        res as unknown as Response,
      );

      expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
      expect(res.setHeader).toHaveBeenCalledWith('Pragma', 'no-cache');
      expect(res.status).toHaveBeenCalledWith(204);
      expect(res.send).toHaveBeenCalledWith();
    });
  });

  describe('a second factor is needed', () => {
    beforeEach(() => {
      handler.main.mockResolvedValue({
        kind: 'second-factor',
        step: 'totp',
        challenge: 'the-challenge',
      });
    });

    it('answers 200 with the step and the challenge as JSON, and nothing else', async () => {
      const res = makeRes();

      await controller.main(
        { username: 'u', password: 'p' },
        makeReq(ALLOWED_ORIGIN),
        res as unknown as Response,
      );

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ step: 'totp', challenge: 'the-challenge' });
      expect(res.send).not.toHaveBeenCalled();
    });

    it('sets Cache-Control: no-store and Pragma: no-cache, so the challenge is never cached', async () => {
      const res = makeRes();

      await controller.main(
        { username: 'u', password: 'p' },
        makeReq(ALLOWED_ORIGIN),
        res as unknown as Response,
      );

      expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
      expect(res.setHeader).toHaveBeenCalledWith('Pragma', 'no-cache');
    });

    it('sets NO hub_session cookie: a challenge is not a session', async () => {
      await controller.main(
        { username: 'u', password: 'p' },
        makeReq(ALLOWED_ORIGIN),
        makeRes() as unknown as Response,
      );

      expect(sessionService.createSessionCookie).not.toHaveBeenCalled();
    });
  });

  describe('failed sign-in', () => {
    it('lets the handler error propagate and sets neither cookie nor status', async () => {
      handler.main.mockRejectedValue(new Error('invalid_grant'));
      const res = makeRes();

      await expect(
        controller.main(
          { username: 'u', password: 'p' },
          makeReq(ALLOWED_ORIGIN),
          res as unknown as Response,
        ),
      ).rejects.toThrow('invalid_grant');
      expect(sessionService.createSessionCookie).not.toHaveBeenCalled();
      expect(res.status).not.toHaveBeenCalled();
    });
  });

  describe('throttling', () => {
    it('attaches ThrottlerGuard to the handler', () => {
      const guards: unknown[] =
        Reflect.getMetadata('__guards__', OAuthSignInController.prototype.main) ?? [];

      expect(guards).toContain(ThrottlerGuard);
    });

    it('reads its budget from THROTTLE_OAUTH_SIGN_IN_LIMIT and THROTTLE_OAUTH_SIGN_IN_TTL_MS', async () => {
      vi.stubEnv('THROTTLE_OAUTH_SIGN_IN_LIMIT', '3');
      vi.stubEnv('THROTTLE_OAUTH_SIGN_IN_TTL_MS', '1234');
      vi.resetModules();

      const { OAuthSignInController: Fresh } = await import('./o-auth-sign-in.controller.js');

      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', Fresh.prototype.main)).toBe(3);
      expect(Reflect.getMetadata('THROTTLER:TTLdefault', Fresh.prototype.main)).toBe(1234);

      vi.unstubAllEnvs();
    });

    it('defaults to 5 requests per 60 seconds', async () => {
      delete process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT;
      delete process.env.THROTTLE_OAUTH_SIGN_IN_TTL_MS;
      vi.resetModules();

      const { OAuthSignInController: Fresh } = await import('./o-auth-sign-in.controller.js');

      expect(Reflect.getMetadata('THROTTLER:LIMITdefault', Fresh.prototype.main)).toBe(5);
      expect(Reflect.getMetadata('THROTTLER:TTLdefault', Fresh.prototype.main)).toBe(60_000);
    });
  });
});
