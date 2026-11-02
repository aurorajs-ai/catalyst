/**
 * Unit tests for OAuthSignInTwoFactorController (`POST /api/o-auth/sign-in/two-factor`): a
 * transport. What matters is the order (Origin first, before the code is looked at), what it
 * forwards, and that the cookie and the 204 exist only when the handler accepted.
 */
import { OAuthHubSessionService, OAuthSignInTwoFactorHandler } from '@app/o-auth/flows/index.js';
import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { Mock, Mocked } from 'vitest';
import { OAuthSignInTwoFactorController } from './o-auth-sign-in-two-factor.controller.js';

const ALLOWED_ORIGIN = 'https://app.example.com';
const EXPIRES_AT = new Date('2030-01-01T08:00:00.000Z');

describe('OAuthSignInTwoFactorController', () => {
  let controller: OAuthSignInTwoFactorController;
  let handler: { main: Mock };
  let sessionService: Mocked<Pick<OAuthHubSessionService, 'createSessionCookie'>>;

  const makeRes = (): Mocked<Pick<Response, 'setHeader' | 'status' | 'send'>> => {
    const res = { setHeader: vi.fn(), status: vi.fn(), send: vi.fn() };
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
    handler = {
      main: vi
        .fn()
        .mockResolvedValue({ accountId: 'acc', sessionId: 'ses', expiresAt: EXPIRES_AT }),
    };
    sessionService = { createSessionCookie: vi.fn() };
    controller = new OAuthSignInTwoFactorController(
      handler as unknown as OAuthSignInTwoFactorHandler,
      sessionService as unknown as OAuthHubSessionService,
      { get: vi.fn(() => ALLOWED_ORIGIN) } as unknown as ConfigService,
    );
  });

  it('rejects a foreign Origin with 403 BEFORE the handler: the code is not checked, the challenge not consumed', async () => {
    const res = makeRes();

    const rejection = controller.main(
      { challenge: 'c', code: '123456' },
      makeReq('https://evil.example'),
      res as unknown as Response,
    );

    await expect(rejection).rejects.toBeInstanceOf(ForbiddenException);
    expect(handler.main).not.toHaveBeenCalled();
    expect(sessionService.createSessionCookie).not.toHaveBeenCalled();
  });

  it('rejects a missing Origin with 403 and never calls the handler', async () => {
    await expect(
      controller.main(
        { challenge: 'c', code: '123456' },
        makeReq(undefined),
        makeRes() as unknown as Response,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(handler.main).not.toHaveBeenCalled();
  });

  it('forwards the challenge and either proof; a non-string field becomes undefined', async () => {
    await controller.main(
      { challenge: 'c', code: '123456' },
      makeReq(ALLOWED_ORIGIN),
      makeRes() as unknown as Response,
    );
    await controller.main(
      { challenge: 7, recoveryCode: 'AAAA', code: null },
      makeReq(ALLOWED_ORIGIN),
      makeRes() as unknown as Response,
    );

    expect(handler.main).toHaveBeenNthCalledWith(1, {
      challenge: 'c',
      code: '123456',
      recoveryCode: undefined,
    });
    expect(handler.main).toHaveBeenNthCalledWith(2, {
      challenge: undefined,
      code: undefined,
      recoveryCode: 'AAAA',
    });
  });

  it('on acceptance signs the cookie with the session, answers 204 no-store and sends no body', async () => {
    const res = makeRes();

    await controller.main(
      { challenge: 'c', code: '123456' },
      makeReq(ALLOWED_ORIGIN),
      res as unknown as Response,
    );

    expect(sessionService.createSessionCookie).toHaveBeenCalledWith(res, 'ses', 'acc', EXPIRES_AT);
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.setHeader).toHaveBeenCalledWith('Pragma', 'no-cache');
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalledWith();
  });

  it('on a refusal lets the error propagate: no cookie, no status', async () => {
    handler.main.mockRejectedValue(new Error('invalid_code'));
    const res = makeRes();

    await expect(
      controller.main(
        { challenge: 'c', code: '000000' },
        makeReq(ALLOWED_ORIGIN),
        res as unknown as Response,
      ),
    ).rejects.toThrow('invalid_code');
    expect(sessionService.createSessionCookie).not.toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('is throttled with the sign-in budget: ThrottlerGuard attached, limit 5 per 60 s by default', () => {
    const guards: unknown[] =
      Reflect.getMetadata('__guards__', OAuthSignInTwoFactorController.prototype.main) ?? [];

    expect(guards).toContain(ThrottlerGuard);
    expect(
      Reflect.getMetadata('THROTTLER:LIMITdefault', OAuthSignInTwoFactorController.prototype.main),
    ).toBe(5);
    expect(
      Reflect.getMetadata('THROTTLER:TTLdefault', OAuthSignInTwoFactorController.prototype.main),
    ).toBe(60_000);
  });
});
