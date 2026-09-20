/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
// 1 - export DTOs
export { OAuthCreateRefreshTokenDto } from './dto/o-auth-create-refresh-token.dto.js';
export { OAuthRefreshTokenDto } from './dto/o-auth-refresh-token.dto.js';
export { OAuthUpdateRefreshTokenByIdDto } from './dto/o-auth-update-refresh-token-by-id.dto.js';
export { OAuthUpdateRefreshTokensDto } from './dto/o-auth-update-refresh-tokens.dto.js';

// 2 - export controllers
export {
  OAuthDeleteRefreshTokenByIdController,
  OAuthFindRefreshTokenByIdController,
  OAuthFindRefreshTokenController,
  OAuthGetRefreshTokensController,
  OAuthPaginateRefreshTokensController,
};

// 3 - export resolvers
export {
  OAuthDeleteRefreshTokenByIdResolver,
  OAuthFindRefreshTokenByIdResolver,
  OAuthFindRefreshTokenResolver,
  OAuthGetRefreshTokensResolver,
  OAuthPaginateRefreshTokensResolver,
};

// 4 - import controllers
import { OAuthDeleteRefreshTokenByIdController } from './controllers/o-auth-delete-refresh-token-by-id.controller.js';
import { OAuthFindRefreshTokenByIdController } from './controllers/o-auth-find-refresh-token-by-id.controller.js';
import { OAuthFindRefreshTokenController } from './controllers/o-auth-find-refresh-token.controller.js';
import { OAuthGetRefreshTokensController } from './controllers/o-auth-get-refresh-tokens.controller.js';
import { OAuthPaginateRefreshTokensController } from './controllers/o-auth-paginate-refresh-tokens.controller.js';

// 5 - import resolvers
import { OAuthDeleteRefreshTokenByIdResolver } from './resolvers/o-auth-delete-refresh-token-by-id.resolver.js';
import { OAuthFindRefreshTokenByIdResolver } from './resolvers/o-auth-find-refresh-token-by-id.resolver.js';
import { OAuthFindRefreshTokenResolver } from './resolvers/o-auth-find-refresh-token.resolver.js';
import { OAuthGetRefreshTokensResolver } from './resolvers/o-auth-get-refresh-tokens.resolver.js';
import { OAuthPaginateRefreshTokensResolver } from './resolvers/o-auth-paginate-refresh-tokens.resolver.js';

export const OAuthRefreshTokenApiControllers = [
  OAuthPaginateRefreshTokensController,
  OAuthGetRefreshTokensController,
  OAuthFindRefreshTokenByIdController,
  OAuthFindRefreshTokenController,
  OAuthDeleteRefreshTokenByIdController,
];

export const OAuthRefreshTokenApiResolvers = [
  OAuthPaginateRefreshTokensResolver,
  OAuthGetRefreshTokensResolver,
  OAuthFindRefreshTokenByIdResolver,
  OAuthFindRefreshTokenResolver,
  OAuthDeleteRefreshTokenByIdResolver,
];
