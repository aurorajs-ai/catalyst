/**
 * Hand-maintained — OAuth2 protocol flows API surface (transports only).
 */

// 1 - export controllers
export { OAuthCreateTokenController, OAuthGetJwksController, OAuthRevokeTokenController };

// 2 - export resolvers
export { OAuthCreateTokenResolver, OAuthRevokeTokenResolver };

// 3 - import controllers
import { OAuthCreateTokenController } from './controllers/o-auth-create-token.controller';
import { OAuthGetJwksController } from './controllers/o-auth-get-jwks.controller';
import { OAuthRevokeTokenController } from './controllers/o-auth-revoke-token.controller';

// 4 - import resolvers
import { OAuthCreateTokenResolver } from './resolvers/o-auth-create-token.resolver';
import { OAuthRevokeTokenResolver } from './resolvers/o-auth-revoke-token.resolver';

export const OAuthFlowsApiControllers = [
  OAuthCreateTokenController,
  OAuthGetJwksController,
  OAuthRevokeTokenController,
];

export const OAuthFlowsApiResolvers = [OAuthCreateTokenResolver, OAuthRevokeTokenResolver];
