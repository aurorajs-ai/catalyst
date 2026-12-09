import { HttpStatus, ServiceUnavailableException } from '@nestjs/common';

/**
 * The token controller is registered whatever `OAUTH_STRATEGY` is, but `IJwtSigner.signAccess`
 * only works in `local-provider` mode and throws `TokenIssuanceDisabledError` elsewhere. 503
 * because the cause is the deployment mode, not the client's input.
 *
 * Sibling of the other `/token` errors: no `message`/`translation`, since the token endpoint is
 * not consumed by the admin UI's global error toast. `ImpersonationUnavailableError` is not
 * reused: its code and translation name a different flow.
 */
export class TokenIssuanceUnavailableError extends ServiceUnavailableException {
  constructor() {
    super({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      error: 'token_issuance_unavailable',
      error_description: 'Token issuance is not available under the current OAuth strategy.',
    });
  }
}
