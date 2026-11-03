/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
// 1 - export DTOs
export { OAuthAuthorizationCodeDto } from './dto/o-auth-authorization-code.dto.js';
export { OAuthUpdateAuthorizationCodeByIdDto } from './dto/o-auth-update-authorization-code-by-id.dto.js';
export { OAuthUpdateAuthorizationCodesDto } from './dto/o-auth-update-authorization-codes.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  OAuthCreateAuthorizationCodeResolver,
  OAuthDeleteAuthorizationCodeByIdResolver,
  OAuthFindAuthorizationCodeByIdResolver,
  OAuthPaginateAuthorizationCodesResolver,
  OAuthUpdateAuthorizationCodeByIdResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { OAuthCreateAuthorizationCodeResolver } from './resolvers/o-auth-create-authorization-code.resolver.js';
import { OAuthDeleteAuthorizationCodeByIdResolver } from './resolvers/o-auth-delete-authorization-code-by-id.resolver.js';
import { OAuthFindAuthorizationCodeByIdResolver } from './resolvers/o-auth-find-authorization-code-by-id.resolver.js';
import { OAuthPaginateAuthorizationCodesResolver } from './resolvers/o-auth-paginate-authorization-codes.resolver.js';
import { OAuthUpdateAuthorizationCodeByIdResolver } from './resolvers/o-auth-update-authorization-code-by-id.resolver.js';

export const OAuthAuthorizationCodeApiControllers = [];

export const OAuthAuthorizationCodeApiResolvers = [
  OAuthCreateAuthorizationCodeResolver,
  OAuthPaginateAuthorizationCodesResolver,
  OAuthFindAuthorizationCodeByIdResolver,
  OAuthUpdateAuthorizationCodeByIdResolver,
  OAuthDeleteAuthorizationCodeByIdResolver,
];
