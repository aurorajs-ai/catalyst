import { BadRequestException, HttpStatus } from '@nestjs/common';

/**
 * `invalid_challenge` — the sign-in challenge is unknown, expired, already consumed, replaced, of
 * the wrong kind for the endpoint, or its account is no longer active. The client restarts from the
 * password. Returned with HTTP 400. One fixed description that names no cause, like `invalid_grant`.
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class InvalidChallengeError extends BadRequestException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'invalid_challenge',
      error_description: 'The sign-in challenge is invalid or has expired.',
    });
  }
}
