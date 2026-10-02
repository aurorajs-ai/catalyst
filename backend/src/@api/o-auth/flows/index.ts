/**
 * Hand-maintained — OAuth2 protocol flows API surface (transports only).
 */

// 1 - export controllers
export {
  OAuthAuthorizeController,
  OAuthCreateImpersonateTokenController,
  OAuthCreateTokenController,
  OAuthGetJwksController,
  OAuthLogoutController,
  OAuthRevokeTokenController,
  OAuthSignInController,
};

// 2 - export resolvers
export { OAuthCreateImpersonateTokenResolver };

// 3 - import controllers
import { OAuthAuthorizeController } from './controllers/o-auth-authorize.controller.js';
import { OAuthCreateImpersonateTokenController } from './controllers/o-auth-create-impersonate-token.controller.js';
import { OAuthCreateTokenController } from './controllers/o-auth-create-token.controller.js';
import { OAuthGetJwksController } from './controllers/o-auth-get-jwks.controller.js';
import { OAuthLogoutController } from './controllers/o-auth-logout.controller.js';
import { OAuthRevokeTokenController } from './controllers/o-auth-revoke-token.controller.js';
import { OAuthSignInController } from './controllers/o-auth-sign-in.controller.js';

// 4 - import resolvers
import { OAuthCreateImpersonateTokenResolver } from './resolvers/o-auth-create-impersonate-token.resolver.js';

export const OAuthFlowsApiControllers = [
  OAuthAuthorizeController,
  OAuthCreateImpersonateTokenController,
  OAuthCreateTokenController,
  OAuthGetJwksController,
  OAuthLogoutController,
  OAuthRevokeTokenController,
  OAuthSignInController,
];

export const OAuthFlowsApiResolvers = [OAuthCreateImpersonateTokenResolver];
