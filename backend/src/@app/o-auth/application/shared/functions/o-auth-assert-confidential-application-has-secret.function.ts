import { OAuthApplicationTokenEndpointAuthMethodEnum } from '@api/graphql.js';
import { BadRequestException, HttpStatus } from '@nestjs/common';

/**
 * Rejects the RESULTING state of an application that is confidential (`CLIENT_SECRET_BASIC`) but
 * has no secret: `authenticateApplication` refuses a null secret, so such an application could
 * never authenticate and the failure would stay silent until the first login attempt.
 *
 * An omitted `tokenEndpointAuthMethod` counts as `CLIENT_SECRET_BASIC` (the column default).
 * Callers pass the state AFTER applying the payload: on update, the presented value if any,
 * otherwise the stored one.
 */
export function assertConfidentialApplicationHasSecret(state: {
  tokenEndpointAuthMethod?: OAuthApplicationTokenEndpointAuthMethodEnum | null;
  secret?: string | null;
}): void {
  const method =
    state.tokenEndpointAuthMethod ??
    OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC;

  if (method !== OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC) {
    return;
  }

  if (typeof state.secret === 'string' && state.secret.length > 0) {
    return;
  }

  throw new BadRequestException({
    statusCode: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    message: 'A confidential application (CLIENT_SECRET_BASIC) requires a secret.',
    translation: 'o-auth.application.Errors.SecretRequired',
  });
}
