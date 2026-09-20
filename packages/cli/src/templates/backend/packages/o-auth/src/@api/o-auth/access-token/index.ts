/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
// 1 - export DTOs
export { OAuthAccessTokenDto } from './dto/o-auth-access-token.dto.js';
export { OAuthCreateAccessTokenDto } from './dto/o-auth-create-access-token.dto.js';
export { OAuthUpdateAccessTokenByIdDto } from './dto/o-auth-update-access-token-by-id.dto.js';
export { OAuthUpdateAccessTokensDto } from './dto/o-auth-update-access-tokens.dto.js';

// 2 - export controllers
export {
  OAuthCountAccessTokenController,
  OAuthDeleteAccessTokenByIdController,
  OAuthFindAccessTokenByIdController,
  OAuthFindAccessTokenController,
  OAuthGetAccessTokensController,
  OAuthPaginateAccessTokensController,
};

// 3 - export resolvers
export {
  OAuthCountAccessTokenResolver,
  OAuthDeleteAccessTokenByIdResolver,
  OAuthFindAccessTokenByIdResolver,
  OAuthFindAccessTokenResolver,
  OAuthGetAccessTokensResolver,
  OAuthPaginateAccessTokensResolver,
};

// 4 - import controllers
import { OAuthCountAccessTokenController } from './controllers/o-auth-count-access-token.controller.js';
import { OAuthDeleteAccessTokenByIdController } from './controllers/o-auth-delete-access-token-by-id.controller.js';
import { OAuthFindAccessTokenByIdController } from './controllers/o-auth-find-access-token-by-id.controller.js';
import { OAuthFindAccessTokenController } from './controllers/o-auth-find-access-token.controller.js';
import { OAuthGetAccessTokensController } from './controllers/o-auth-get-access-tokens.controller.js';
import { OAuthPaginateAccessTokensController } from './controllers/o-auth-paginate-access-tokens.controller.js';

// 5 - import resolvers
import { OAuthCountAccessTokenResolver } from './resolvers/o-auth-count-access-token.resolver.js';
import { OAuthDeleteAccessTokenByIdResolver } from './resolvers/o-auth-delete-access-token-by-id.resolver.js';
import { OAuthFindAccessTokenByIdResolver } from './resolvers/o-auth-find-access-token-by-id.resolver.js';
import { OAuthFindAccessTokenResolver } from './resolvers/o-auth-find-access-token.resolver.js';
import { OAuthGetAccessTokensResolver } from './resolvers/o-auth-get-access-tokens.resolver.js';
import { OAuthPaginateAccessTokensResolver } from './resolvers/o-auth-paginate-access-tokens.resolver.js';

export const OAuthAccessTokenApiControllers = [
  OAuthPaginateAccessTokensController,
  OAuthGetAccessTokensController,
  OAuthFindAccessTokenByIdController,
  OAuthFindAccessTokenController,
  OAuthDeleteAccessTokenByIdController,
  OAuthCountAccessTokenController,
];

export const OAuthAccessTokenApiResolvers = [
  OAuthPaginateAccessTokensResolver,
  OAuthGetAccessTokensResolver,
  OAuthFindAccessTokenByIdResolver,
  OAuthFindAccessTokenResolver,
  OAuthDeleteAccessTokenByIdResolver,
  OAuthCountAccessTokenResolver,
];
