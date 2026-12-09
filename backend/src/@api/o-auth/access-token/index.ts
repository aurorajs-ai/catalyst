/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
// 1 - export DTOs
export { OAuthAccessTokenDto } from './dto/o-auth-access-token.dto.js';
export { OAuthUpdateAccessTokenByIdDto } from './dto/o-auth-update-access-token-by-id.dto.js';
export { OAuthUpdateAccessTokensDto } from './dto/o-auth-update-access-tokens.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  OAuthCountAccessTokenResolver,
  OAuthDeleteAccessTokenByIdResolver,
  OAuthGetAccessTokensResolver,
  OAuthPaginateAccessTokensResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { OAuthCountAccessTokenResolver } from './resolvers/o-auth-count-access-token.resolver.js';
import { OAuthDeleteAccessTokenByIdResolver } from './resolvers/o-auth-delete-access-token-by-id.resolver.js';
import { OAuthGetAccessTokensResolver } from './resolvers/o-auth-get-access-tokens.resolver.js';
import { OAuthPaginateAccessTokensResolver } from './resolvers/o-auth-paginate-access-tokens.resolver.js';

export const OAuthAccessTokenApiControllers = [];

export const OAuthAccessTokenApiResolvers = [
  OAuthPaginateAccessTokensResolver,
  OAuthGetAccessTokensResolver,
  OAuthDeleteAccessTokenByIdResolver,
  OAuthCountAccessTokenResolver,
];
