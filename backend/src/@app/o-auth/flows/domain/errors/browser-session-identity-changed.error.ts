import { ConflictException, HttpStatus } from '@nestjs/common';

/** The session no longer acts as the identity that the request was made under. */
export class OAuthBrowserSessionIdentityChangedError extends ConflictException {
  constructor() {
    super({
      statusCode: HttpStatus.CONFLICT,
      error: 'session_identity_changed',
      error_description: 'The identity of the session changed.',
    });
  }
}
