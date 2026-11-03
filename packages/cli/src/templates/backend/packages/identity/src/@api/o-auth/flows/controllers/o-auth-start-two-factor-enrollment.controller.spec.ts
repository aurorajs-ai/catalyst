import { OAuthStartTwoFactorEnrollmentHandler } from '@app/o-auth/flows/index.js';
import { ForbiddenException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import type { Mock, Mocked } from 'vitest';
import { OAuthStartTwoFactorEnrollmentController } from './o-auth-start-two-factor-enrollment.controller.js';

const ALLOWED_ORIGIN = 'https://app.example.com';

describe('OAuthStartTwoFactorEnrollmentController', () => {
  let controller: OAuthStartTwoFactorEnrollmentController;
  let handler: { main: Mock };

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
    handler = { main: vi.fn().mockResolvedValue({ otpauthUri: 'otpauth://x', secret: 'S' }) };
    controller = new OAuthStartTwoFactorEnrollmentController(
      handler as unknown as OAuthStartTwoFactorEnrollmentHandler,
      { get: vi.fn(() => ALLOWED_ORIGIN) } as unknown as ConfigService,
    );
  });

  it('rejects a foreign or missing Origin with 403 before the handler generates anything', async () => {
    for (const origin of ['https://evil.example', undefined]) {
      await expect(
        controller.main({ challenge: 'c' }, makeReq(origin), makeRes() as unknown as Response),
      ).rejects.toBeInstanceOf(ForbiddenException);
    }
    expect(handler.main).not.toHaveBeenCalled();
  });

  it('forwards the challenge only; a non-string one becomes undefined', async () => {
    await controller.main(
      { challenge: 'c', code: '1' },
      makeReq(ALLOWED_ORIGIN),
      makeRes() as never,
    );
    await controller.main({ challenge: 4 }, makeReq(ALLOWED_ORIGIN), makeRes() as never);

    expect(handler.main).toHaveBeenNthCalledWith(1, { challenge: 'c' });
    expect(handler.main).toHaveBeenNthCalledWith(2, { challenge: undefined });
  });

  it('answers 200 JSON with the URI and the secret, no-store, and sets no cookie', async () => {
    const res = makeRes();

    await controller.main({ challenge: 'c' }, makeReq(ALLOWED_ORIGIN), res as unknown as Response);

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({ otpauthUri: 'otpauth://x', secret: 'S' });
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    expect(res.setHeader).toHaveBeenCalledWith('Pragma', 'no-cache');
    expect(res.setHeader).not.toHaveBeenCalledWith('Set-Cookie', expect.anything());
  });

  it('lets a handler refusal propagate without answering', async () => {
    handler.main.mockRejectedValue(new Error('invalid_challenge'));
    const res = makeRes();

    await expect(
      controller.main({ challenge: 'c' }, makeReq(ALLOWED_ORIGIN), res as unknown as Response),
    ).rejects.toThrow('invalid_challenge');
    expect(res.json).not.toHaveBeenCalled();
  });

  it('is throttled with the sign-in budget', () => {
    const guards: unknown[] =
      Reflect.getMetadata('__guards__', OAuthStartTwoFactorEnrollmentController.prototype.main) ??
      [];

    expect(guards).toContain(ThrottlerGuard);
    expect(
      Reflect.getMetadata(
        'THROTTLER:LIMITdefault',
        OAuthStartTwoFactorEnrollmentController.prototype.main,
      ),
    ).toBe(5);
  });
});
