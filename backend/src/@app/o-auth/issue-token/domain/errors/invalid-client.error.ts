import { UnauthorizedException } from '@nestjs/common';

/**
 * RFC 6749 §5.2 — `invalid_client`: client authentication failed (unknown client_id, no
 * client authentication included, or unsupported authentication method). Returned with
 * HTTP 401.
 */
export class InvalidClientError extends UnauthorizedException {
  constructor() {
    super({ error: 'invalid_client' });
  }
}
