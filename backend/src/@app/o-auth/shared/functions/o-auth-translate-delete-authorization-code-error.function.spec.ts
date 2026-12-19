import { ConflictException } from '@nestjs/common';
import { oAuthTranslateDeleteAuthorizationCodeError } from './o-auth-translate-delete-authorization-code-error.function.js';

// Drizzle surfaces the driver error as `DrizzleQueryError.cause`.
const queryError = (code: string) => new Error('Failed query', { cause: { code } });

describe('oAuthTranslateDeleteAuthorizationCodeError (BR-OAUTH-AUTHCODE-009)', () => {
  it.each([
    ['23503', 'foreign_key_violation'],
    ['23001', 'restrict_violation'],
  ])('translates SQLSTATE %s (%s) into the 409 authorizationCodeHasRefreshTokens', (code) => {
    const translated = oAuthTranslateDeleteAuthorizationCodeError(queryError(code));

    expect(translated).toBeInstanceOf(ConflictException);
    expect((translated as ConflictException).getResponse()).toEqual({
      statusCode: 409,
      message: 'The authorization code has refresh tokens and cannot be deleted',
      translation: 'o-auth.authorization-code.Errors.HasRefreshTokens',
    });
  });

  it('returns any other error unchanged', () => {
    const error = queryError('23505');

    expect(oAuthTranslateDeleteAuthorizationCodeError(error)).toBe(error);
  });

  it('returns a value that is not an Error unchanged', () => {
    expect(oAuthTranslateDeleteAuthorizationCodeError('boom')).toBe('boom');
  });
});
