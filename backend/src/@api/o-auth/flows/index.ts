/**
 * Hand-maintained — OAuth2 protocol flows API surface (transports only).
 */

// 1 - export controllers
export { OAuthCreateTokenController, OAuthGetJwksController };

// 2 - export resolvers
export { OAuthCreateTokenResolver };

// 3 - import controllers
import { OAuthCreateTokenController } from './controllers/o-auth-create-token.controller';
import { OAuthGetJwksController } from './controllers/o-auth-get-jwks.controller';

// 4 - import resolvers
import { OAuthCreateTokenResolver } from './resolvers/o-auth-create-token.resolver';

export const OAuthFlowsApiControllers = [OAuthCreateTokenController, OAuthGetJwksController];

export const OAuthFlowsApiResolvers = [OAuthCreateTokenResolver];
