import { OAUTH_SECOND_FACTOR } from '@bridges/o-auth/second-factor/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import {
  InvalidChallengeError,
  InvalidCodeError,
  InvalidRequestError,
  TwoFactorLockedError,
} from '../../domain/errors/index.js';
import { OAuthConfirmTwoFactorEnrollmentHandler } from './o-auth-confirm-two-factor-enrollment.handler.js';
import { OAuthCompleteSignInService } from './services/o-auth-complete-sign-in.service.js';

const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';
const EXPIRES_AT = new Date('2030-01-01T08:00:00.000Z');
const CODES = ['C1', 'C2'];

describe('OAuthConfirmTwoFactorEnrollmentHandler', () => {
  let handler: OAuthConfirmTwoFactorEnrollmentHandler;
  let secondFactor: { confirmEnrollment: Mock };
  let completeSignIn: { main: Mock };

  beforeEach(async () => {
    secondFactor = {
      confirmEnrollment: vi
        .fn()
        .mockResolvedValue({ status: 'accepted', accountId: ACCOUNT_ID, recoveryCodes: CODES }),
    };
    completeSignIn = {
      main: vi.fn().mockResolvedValue({ sessionId: 'ses-1', expiresAt: EXPIRES_AT }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthConfirmTwoFactorEnrollmentHandler,
        { provide: OAUTH_SECOND_FACTOR, useValue: secondFactor },
        { provide: OAuthCompleteSignInService, useValue: completeSignIn },
      ],
    }).compile();
    handler = module.get(OAuthConfirmTwoFactorEnrollmentHandler);
  });

  it.each([
    ['no challenge', { code: '123456' }],
    ['an empty challenge', { challenge: '', code: '123456' }],
    ['no code', { challenge: 'c' }],
    ['an empty code', { challenge: 'c', code: '' }],
  ])('rejects %s as invalid_request before touching the port', async (_label, input) => {
    await expect(handler.main(input)).rejects.toBeInstanceOf(InvalidRequestError);
    expect(secondFactor.confirmEnrollment).not.toHaveBeenCalled();
  });

  it('on acceptance creates the session once and returns it with the recovery codes', async () => {
    const result = await handler.main({ challenge: 'c', code: '123456' });

    expect(secondFactor.confirmEnrollment).toHaveBeenCalledWith('c', '123456');
    expect(completeSignIn.main).toHaveBeenCalledTimes(1);
    expect(completeSignIn.main).toHaveBeenCalledWith(ACCOUNT_ID);
    expect(result).toEqual({
      accountId: ACCOUNT_ID,
      sessionId: 'ses-1',
      expiresAt: EXPIRES_AT,
      recoveryCodes: CODES,
    });
  });

  it.each([
    ['invalid-code', InvalidCodeError],
    ['locked', TwoFactorLockedError],
    ['invalid-challenge', InvalidChallengeError],
  ])('maps the status %s to its OAuth error and creates no session', async (status, ErrorClass) => {
    secondFactor.confirmEnrollment.mockResolvedValue({ status });

    await expect(handler.main({ challenge: 'c', code: '123456' })).rejects.toBeInstanceOf(
      ErrorClass,
    );
    expect(completeSignIn.main).not.toHaveBeenCalled();
  });
});
