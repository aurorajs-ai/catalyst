import { ConflictException } from '@nestjs/common';

// Postgres foreign_key_violation (ON DELETE NO ACTION) and restrict_violation (ON DELETE RESTRICT).
// Drizzle surfaces the driver error as `DrizzleQueryError.cause`.
const AUTHORIZATION_CODE_HAS_REFRESH_TOKENS_CODES: readonly unknown[] = ['23503', '23001'];

/**
 * An authorization code that still has refresh tokens cannot be deleted: the foreign key of
 * `o_auth_refresh_token.authorization_code_id` refuses it. Any other failure is returned
 * unchanged.
 *
 * @rule BR-OAUTH-AUTHCODE-009
 */
export function oAuthTranslateDeleteAuthorizationCodeError(error: unknown): unknown {
  const cause =
    error instanceof Error ? (error.cause as { code?: unknown } | undefined) : undefined;

  if (!AUTHORIZATION_CODE_HAS_REFRESH_TOKENS_CODES.includes(cause?.code)) return error;

  return new ConflictException({
    statusCode: 409,
    message: 'The authorization code has refresh tokens and cannot be deleted',
    translation: 'o-auth.authorization-code.Errors.HasRefreshTokens',
  });
}
