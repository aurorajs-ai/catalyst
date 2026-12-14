import { BadRequestException, HttpStatus } from '@nestjs/common';

/**
 * RFC 8707 §2 — `invalid_target`: the `resource` parameter names a resource the authorization
 * server does not serve for this request. Returned with HTTP 400, and never as a redirect.
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class InvalidTargetError extends BadRequestException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'invalid_target',
      error_description: 'The requested resource is invalid or not served by this server.',
    });
  }
}
