import { BadRequestException, HttpStatus } from '@nestjs/common';

/**
 * RFC 6749 §5.2 — `invalid_grant`: provided authorization grant (password, refresh_token,
 * etc.) is invalid, expired, revoked, does not match the redirection URI used in the
 * authorization request, or was issued to another client. Returned with HTTP 400.
 *
 * Critically, this single error covers ALL grant-related failure modes: sign-in with bad
 * credentials (user not found, password mismatch, account inactive), an authorization code that
 * is unknown, expired, already used, issued to another client or bound to another redirect URI,
 * and a refresh token that is expired, revoked, unknown or reused, to prevent enumeration attacks
 * per RFC 6819 §5.3.4. For the same reason `error_description` is ONE fixed text that names no
 * cause (it also covers locked accounts and refresh-token reuse).
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`. Without it the field
 * is absent and any frontend code reading `originalError.error` silently receives undefined.
 */
export class InvalidGrantError extends BadRequestException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'invalid_grant',
      error_description: 'The provided authorization grant is invalid.',
    });
  }
}
