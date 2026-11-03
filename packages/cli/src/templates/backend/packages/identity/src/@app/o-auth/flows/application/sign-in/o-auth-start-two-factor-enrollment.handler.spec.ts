import { OAUTH_SECOND_FACTOR } from '@bridges/o-auth/second-factor/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { InvalidChallengeError, InvalidRequestError } from '../../domain/errors/index.js';
import { OAuthStartTwoFactorEnrollmentHandler } from './o-auth-start-two-factor-enrollment.handler.js';
import { OAuthCompleteSignInService } from './services/o-auth-complete-sign-in.service.js';

describe('OAuthStartTwoFactorEnrollmentHandler', () => {
  let handler: OAuthStartTwoFactorEnrollmentHandler;
  let secondFactor: { startEnrollment: Mock };
  let completeSignIn: { main: Mock };

  beforeEach(async () => {
    secondFactor = {
      startEnrollment: vi
        .fn()
        .mockResolvedValue({ status: 'started', otpauthUri: 'otpauth://x', secret: 'SECRET' }),
    };
    completeSignIn = { main: vi.fn() };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthStartTwoFactorEnrollmentHandler,
        { provide: OAUTH_SECOND_FACTOR, useValue: secondFactor },
        { provide: OAuthCompleteSignInService, useValue: completeSignIn },
      ],
    }).compile();
    handler = module.get(OAuthStartTwoFactorEnrollmentHandler);
  });

  it.each([{}, { challenge: '' }, { challenge: '   ' }])(
    'rejects %j as invalid_request before touching the port',
    async (input) => {
      await expect(handler.main(input)).rejects.toBeInstanceOf(InvalidRequestError);
      expect(secondFactor.startEnrollment).not.toHaveBeenCalled();
    },
  );

  it('returns the URI and the secret, and never creates a session (the challenge is not consumed)', async () => {
    await expect(handler.main({ challenge: 'c' })).resolves.toEqual({
      otpauthUri: 'otpauth://x',
      secret: 'SECRET',
    });
    expect(secondFactor.startEnrollment).toHaveBeenCalledWith('c');
    expect(completeSignIn.main).not.toHaveBeenCalled();
  });

  it('answers invalid_challenge for a challenge the port refuses (a totp challenge cannot enrol)', async () => {
    secondFactor.startEnrollment.mockResolvedValue({ status: 'invalid-challenge' });

    await expect(handler.main({ challenge: 'c' })).rejects.toBeInstanceOf(InvalidChallengeError);
  });
});
