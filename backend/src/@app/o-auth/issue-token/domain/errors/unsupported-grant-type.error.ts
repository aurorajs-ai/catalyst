import { BadRequestException } from '@nestjs/common';

/**
 * RFC 6749 §5.2 — `unsupported_grant_type`: authorization grant type is not supported
 * by the authorization server. Returned with HTTP 400.
 */
export class UnsupportedGrantTypeError extends BadRequestException {
  constructor() {
    super({ error: 'unsupported_grant_type' });
  }
}
