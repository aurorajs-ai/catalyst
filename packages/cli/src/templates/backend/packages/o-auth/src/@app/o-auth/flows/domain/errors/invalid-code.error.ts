import { BadRequestException, HttpStatus } from '@nestjs/common';

/**
 * `invalid_code` — the second-factor code or recovery code is wrong, expired or already used. The
 * challenge stays alive: retries are bounded by the second-factor lockout. Returned with HTTP 400.
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class InvalidCodeError extends BadRequestException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'invalid_code',
      error_description: 'The verification code is not valid.',
    });
  }
}
