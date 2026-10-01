import { CREDENTIAL_VERIFIER } from '@aurora/modules/authentication/domain/ports/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { InvalidGrantError, InvalidRequestError } from '../../domain/errors/index.js';
import { OAuthSignInHandler } from './o-auth-sign-in.handler.js';
import { OAuthCompleteSignInService } from './services/o-auth-complete-sign-in.service.js';

const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';
const EXPIRES_AT = new Date('2030-01-01T08:00:00.000Z');

describe('OAuthSignInHandler', () => {
  let handler: OAuthSignInHandler;
  let verifier: { verify: Mock };
  let completeSignIn: { main: Mock };

  beforeEach(async () => {
    verifier = { verify: vi.fn().mockResolvedValue({ accountId: ACCOUNT_ID }) };
    completeSignIn = {
      main: vi.fn().mockResolvedValue({ sessionId: 'ses-1', expiresAt: EXPIRES_AT }),
    };

    // Only the verifier and the convergence service are provided: the handler must not need a
    // token, credential or application service, because sign-in issues no token.
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthSignInHandler,
        { provide: CREDENTIAL_VERIFIER, useValue: verifier },
        { provide: OAuthCompleteSignInService, useValue: completeSignIn },
      ],
    }).compile();

    handler = module.get(OAuthSignInHandler);
  });

  describe('invalid_request', () => {
    it.each([
      ['username is missing', { password: 'p' }],
      ['username is empty', { username: '', password: 'p' }],
      ['username is whitespace-only', { username: '   ', password: 'p' }],
      ['password is missing', { username: 'u' }],
      ['password is empty', { username: 'u', password: '' }],
    ])('rejects before verifying when %s', async (_label, input) => {
      await expect(handler.main(input)).rejects.toBeInstanceOf(InvalidRequestError);

      expect(verifier.verify).not.toHaveBeenCalled();
      expect(completeSignIn.main).not.toHaveBeenCalled();
    });
  });

  describe('invalid_grant', () => {
    it('throws InvalidGrantError when the verifier returns null (unknown user, wrong password, inactive or locked account)', async () => {
      verifier.verify.mockResolvedValue(null);

      await expect(handler.main({ username: 'u', password: 'p' })).rejects.toBeInstanceOf(
        InvalidGrantError,
      );
      expect(completeSignIn.main).not.toHaveBeenCalled();
    });
  });

  describe('success', () => {
    it('verifies the trimmed username and the password as typed', async () => {
      await handler.main({ username: '  carlos  ', password: ' hunter2 ' });

      expect(verifier.verify).toHaveBeenCalledWith('carlos', ' hunter2 ');
    });

    it('calls the convergence service once with the verified account id', async () => {
      await handler.main({ username: 'u', password: 'p' });

      expect(completeSignIn.main).toHaveBeenCalledTimes(1);
      expect(completeSignIn.main).toHaveBeenCalledWith(ACCOUNT_ID);
    });

    it('returns the account id with the session id and expiry the controller needs for the cookie', async () => {
      const result = await handler.main({ username: 'u', password: 'p' });

      expect(result).toEqual({ accountId: ACCOUNT_ID, sessionId: 'ses-1', expiresAt: EXPIRES_AT });
    });
  });
});
