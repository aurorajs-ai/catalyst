import { OAUTH_SECOND_FACTOR } from '@bridges/o-auth/second-factor/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import {
  InvalidChallengeError,
  InvalidCodeError,
  InvalidRequestError,
  TwoFactorLockedError,
} from '../../domain/errors/index.js';
import { OAuthSignInTwoFactorHandler } from './o-auth-sign-in-two-factor.handler.js';
import { OAuthCompleteSignInService } from './services/o-auth-complete-sign-in.service.js';

const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';
const EXPIRES_AT = new Date('2030-01-01T08:00:00.000Z');

describe('OAuthSignInTwoFactorHandler', () => {
  let handler: OAuthSignInTwoFactorHandler;
  let secondFactor: { verify: Mock };
  let completeSignIn: { main: Mock };

  beforeEach(async () => {
    secondFactor = {
      verify: vi.fn().mockResolvedValue({ status: 'accepted', accountId: ACCOUNT_ID }),
    };
    completeSignIn = {
      main: vi.fn().mockResolvedValue({ sessionId: 'ses-1', expiresAt: EXPIRES_AT }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthSignInTwoFactorHandler,
        { provide: OAUTH_SECOND_FACTOR, useValue: secondFactor },
        { provide: OAuthCompleteSignInService, useValue: completeSignIn },
      ],
    }).compile();
    handler = module.get(OAuthSignInTwoFactorHandler);
  });

  describe('invalid_request', () => {
    it.each([
      ['no challenge', { code: '123456' }],
      ['an empty challenge', { challenge: '', code: '123456' }],
      ['a whitespace challenge', { challenge: '  ', code: '123456' }],
      ['no proof', { challenge: 'c' }],
      ['both proofs', { challenge: 'c', code: '123456', recoveryCode: 'AAAA' }],
      ['an empty code', { challenge: 'c', code: '' }],
      ['an empty recovery code', { challenge: 'c', recoveryCode: '' }],
    ])('rejects %s before touching the port', async (_label, input) => {
      await expect(handler.main(input)).rejects.toBeInstanceOf(InvalidRequestError);

      expect(secondFactor.verify).not.toHaveBeenCalled();
      expect(completeSignIn.main).not.toHaveBeenCalled();
    });
  });

  describe('accepted', () => {
    it('verifies a TOTP code and creates the session through the convergence point exactly once', async () => {
      const result = await handler.main({ challenge: 'c', code: '123456' });

      expect(secondFactor.verify).toHaveBeenCalledWith('c', { code: '123456' });
      expect(completeSignIn.main).toHaveBeenCalledTimes(1);
      expect(completeSignIn.main).toHaveBeenCalledWith(ACCOUNT_ID);
      expect(result).toEqual({ accountId: ACCOUNT_ID, sessionId: 'ses-1', expiresAt: EXPIRES_AT });
    });

    it('verifies a recovery code the same way', async () => {
      await handler.main({ challenge: 'c', recoveryCode: 'AAAA-BBBB' });

      expect(secondFactor.verify).toHaveBeenCalledWith('c', { recoveryCode: 'AAAA-BBBB' });
      expect(completeSignIn.main).toHaveBeenCalledTimes(1);
    });

    it('trims the challenge but passes the code as typed', async () => {
      await handler.main({ challenge: ' c ', code: ' 123456 ' });

      expect(secondFactor.verify).toHaveBeenCalledWith('c', { code: ' 123456 ' });
    });
  });

  describe('refused', () => {
    it.each([
      ['invalid-code', InvalidCodeError],
      ['locked', TwoFactorLockedError],
      ['invalid-challenge', InvalidChallengeError],
    ])(
      'maps the status %s to its OAuth error and creates no session',
      async (status, ErrorClass) => {
        secondFactor.verify.mockResolvedValue({ status });

        await expect(handler.main({ challenge: 'c', code: '123456' })).rejects.toBeInstanceOf(
          ErrorClass,
        );
        expect(completeSignIn.main).not.toHaveBeenCalled();
      },
    );
  });
});
