import {
  OAuthConfirmTwoFactorEnrollmentHandler,
  OAuthHubSessionService,
} from '@app/o-auth/flows/index.js';
import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { Mock, Mocked } from 'vitest';
import { OAuthConfirmTwoFactorEnrollmentController } from './o-auth-confirm-two-factor-enrollment.controller.js';

const ALLOWED_ORIGIN = 'https://app.example.com';
const EXPIRES_AT = new Date('2030-01-01T08:00:00.000Z');

describe('OAuthConfirmTwoFactorEnrollmentController', () => {
  let controller: OAuthConfirmTwoFactorEnrollmentController;
  let handler: { main: Mock };
  let sessionService: Mocked<Pick<OAuthHubSessionService, 'createSessionCookie'>>;

  const makeRes = (): Mocked<Pick<Response, 'setHeader' | 'status' | 'json'>> => {
    const res = { setHeader: vi.fn(), status: vi.fn(), json: vi.fn() };
    res.status.mockReturnValue(res);
    return res;
  };
  const makeReq = (origin: string | undefined): Request =>
    ({
      headers: origin === undefined ? {} : { origin },
      protocol: 'https',
      get: () => 'api.example.com',
    }) as unknown as Request;

  beforeEach(() => {
    handler = {
      main: vi.fn().mockResolvedValue({
        accountId: 'acc',
        sessionId: 'ses',
        expiresAt: EXPIRES_AT,
        recoveryCodes: ['C1', 'C2'],
      }),
    };
    sessionService = { createSessionCookie: vi.fn() };
    controller = new OAuthConfirmTwoFactorEnrollmentController(
      handler as unknown as OAuthConfirmTwoFactorEnrollmentHandler,
      sessionService as unknown as OAuthHubSessionService,
      { get: vi.fn(() => ALLOWED_ORIGIN) } as unknown as ConfigService,
    );
  });

  it('rejects a foreign or missing Origin with 403 before the code is checked', async () => {
    for (const origin of ['https://evil.example', undefined]) {
      await expect(
        controller.main(
          { challenge: 'c', code: '123456' },
          makeReq(origin),
          makeRes() as unknown as Response,
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    }
    expect(handler.main).not.toHaveBeenCalled();
    expect(sessionService.createSessionCookie).not.toHaveBeenCalled();
  });

  it('forwards the challenge and the code; non-string fields become undefined', async () => {
    await controller.main(
      { challenge: 'c', code: '123456' },
      makeReq(ALLOWED_ORIGIN),
      makeRes() as never,
    );
    await controller.main({ challenge: 1, code: 2 }, makeReq(ALLOWED_ORIGIN), makeRes() as never);

    expect(handler.main).toHaveBeenNthCalledWith(1, { challenge: 'c', code: '123456' });
    expect(handler.main).toHaveBeenNthCalledWith(2, { challenge: undefined, code: undefined });
  });

  it('on acceptance sets the cookie and answers 200 JSON with the recovery codes, no-store', async () => {
    const res = makeRes();

    await controller.main(
      { challenge: 'c', code: '123456' },
      makeReq(ALLOWED_ORIGIN),
      res as unknown as Response,
    );

    expect(sessionService.createSessionCookie).toHaveBeenCalledWith(res, 'ses', 'acc', EXPIRES_AT);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ recoveryCodes: ['C1', 'C2'] });
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.setHeader).toHaveBeenCalledWith('Pragma', 'no-cache');
  });

  it('on a refusal propagates the error: no cookie, no body', async () => {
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
    expect(res.json).not.toHaveBeenCalled();
  });

  it('is throttled with the sign-in budget', () => {
    const guards: unknown[] =
      Reflect.getMetadata('__guards__', OAuthConfirmTwoFactorEnrollmentController.prototype.main) ??
      [];

    expect(guards).toContain(ThrottlerGuard);
    expect(
      Reflect.getMetadata(
        'THROTTLER:LIMITdefault',
        OAuthConfirmTwoFactorEnrollmentController.prototype.main,
      ),
    ).toBe(5);
  });
});
