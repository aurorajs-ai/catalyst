import { BadRequestException, HttpStatus } from '@nestjs/common';

/**
 * `two_factor_locked` — too many wrong second-factor codes: the step refuses every code, even a
 * correct one, until the lock expires. Returned with HTTP 400.
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class TwoFactorLockedError extends BadRequestException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'two_factor_locked',
      error_description: 'Two-factor verification is temporarily locked. Try again later.',
    });
  }
}
