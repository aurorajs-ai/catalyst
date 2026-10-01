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
  OAuthSessionController,
  OAuthSignInController,
};

// 2 - export resolvers
export { OAuthCreateImpersonateTokenResolver, OAuthCreateTokenResolver, OAuthRevokeTokenResolver };

// 3 - import controllers
import { OAuthAuthorizeController } from './controllers/o-auth-authorize.controller.js';
import { OAuthCreateImpersonateTokenController } from './controllers/o-auth-create-impersonate-token.controller.js';
import { OAuthCreateTokenController } from './controllers/o-auth-create-token.controller.js';
import { OAuthGetJwksController } from './controllers/o-auth-get-jwks.controller.js';
import { OAuthLogoutController } from './controllers/o-auth-logout.controller.js';
import { OAuthRevokeTokenController } from './controllers/o-auth-revoke-token.controller.js';
import { OAuthSessionController } from './controllers/o-auth-session.controller.js';
import { OAuthSignInController } from './controllers/o-auth-sign-in.controller.js';

// 4 - import resolvers
import { OAuthCreateImpersonateTokenResolver } from './resolvers/o-auth-create-impersonate-token.resolver.js';
import { OAuthCreateTokenResolver } from './resolvers/o-auth-create-token.resolver.js';
import { OAuthRevokeTokenResolver } from './resolvers/o-auth-revoke-token.resolver.js';

export const OAuthFlowsApiControllers = [
  OAuthAuthorizeController,
  OAuthCreateImpersonateTokenController,
  OAuthCreateTokenController,
  OAuthGetJwksController,
  OAuthLogoutController,
  OAuthRevokeTokenController,
  OAuthSessionController,
  OAuthSignInController,
];

export const OAuthFlowsApiResolvers = [
  OAuthCreateImpersonateTokenResolver,
  OAuthCreateTokenResolver,
  OAuthRevokeTokenResolver,
];
