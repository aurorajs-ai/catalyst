import { BadRequestException, HttpStatus } from '@nestjs/common';

/**
 * RFC 6749 §5.2 — `invalid_request`: the request is missing a required parameter,
 * includes an unsupported parameter value, repeats a parameter, includes multiple
 * credentials, utilizes more than one mechanism for authenticating the client,
 * or is otherwise malformed. Returned with HTTP 400.
 *
 * Raised by the composite handlers when a request omits a field its flow requires (e.g. a
 * REFRESH_TOKEN grant without `refresh_token`, a sign-in without credentials).
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class InvalidRequestError extends BadRequestException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'invalid_request',
      error_description: 'The request is missing a required parameter or is malformed.',
    });
  }
}
