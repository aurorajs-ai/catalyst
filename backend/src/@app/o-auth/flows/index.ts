/**
 * Hand-maintained — OAuth2 protocol flows barrel.
 */

// 1 - export domain
export * from './domain';

// 2 - export services
export { OAuthCreateTokenPasswordService, OAuthCreateTokenRefreshService, OAuthRevokeTokenService };

// 3 - export handlers
export { OAuthCreateTokenHandler, OAuthGetJwksHandler, OAuthRevokeTokenHandler };

// 4 - import services
import { OAuthCreateTokenPasswordService } from './application/create-token/services/o-auth-create-token-password.service';
import { OAuthCreateTokenRefreshService } from './application/create-token/services/o-auth-create-token-refresh.service';
import { OAuthRevokeTokenService } from './application/revoke-token/services/o-auth-revoke-token.service';

// 5 - import handlers
import { OAuthCreateTokenHandler } from './application/create-token/o-auth-create-token.handler';
import { OAuthGetJwksHandler } from './application/get-jwks/o-auth-get-jwks.handler';
import { OAuthRevokeTokenHandler } from './application/revoke-token/o-auth-revoke-token.handler';

export const OAuthFlowsHandlers = [
  OAuthCreateTokenHandler,
  OAuthGetJwksHandler,
  OAuthRevokeTokenHandler,
];

export const OAuthFlowsServices = [
  OAuthCreateTokenPasswordService,
  OAuthCreateTokenRefreshService,
  OAuthRevokeTokenService,
];
