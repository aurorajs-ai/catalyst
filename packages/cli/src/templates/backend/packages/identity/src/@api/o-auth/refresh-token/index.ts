/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
// 1 - export DTOs
export { OAuthRefreshTokenDto } from './dto/o-auth-refresh-token.dto.js';
export { OAuthUpdateRefreshTokenByIdDto } from './dto/o-auth-update-refresh-token-by-id.dto.js';
export { OAuthUpdateRefreshTokensDto } from './dto/o-auth-update-refresh-tokens.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export { OAuthDeleteRefreshTokenByIdResolver, OAuthPaginateRefreshTokensResolver };

// 4 - import controllers

// 5 - import resolvers
import { OAuthDeleteRefreshTokenByIdResolver } from './resolvers/o-auth-delete-refresh-token-by-id.resolver.js';
import { OAuthPaginateRefreshTokensResolver } from './resolvers/o-auth-paginate-refresh-tokens.resolver.js';

export const OAuthRefreshTokenApiControllers = [];

export const OAuthRefreshTokenApiResolvers = [
  OAuthPaginateRefreshTokensResolver,
  OAuthDeleteRefreshTokenByIdResolver,
];
