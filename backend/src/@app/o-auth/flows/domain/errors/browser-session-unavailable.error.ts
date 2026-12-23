import { HttpStatus, ServiceUnavailableException } from '@nestjs/common';

/** The issuer did not answer or failed: the same request may succeed later. */
export class OAuthBrowserSessionUnavailableError extends ServiceUnavailableException {
  constructor() {
    super({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      error: 'session_unavailable',
      error_description: 'The issuer of the session is not available.',
    });
  }
}
