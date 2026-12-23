import { HttpStatus, ServiceUnavailableException } from '@nestjs/common';

/**
 * With `OAUTH_STRATEGY=none` there is no issuer, so nothing opens a session. 503 because the cause
 * is the deployment mode, as in `TokenIssuanceUnavailableError`.
 */
export class OAuthBrowserSessionDisabledError extends ServiceUnavailableException {
  constructor() {
    super({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      error: 'browser_session_disabled',
      error_description: 'Browser sessions are not available under the current OAuth strategy.',
    });
  }
}
