/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
// 1 - export DTOs
export { OAuthAuthorizationCodeDto } from './dto/o-auth-authorization-code.dto.js';
export { OAuthUpdateAuthorizationCodeByIdDto } from './dto/o-auth-update-authorization-code-by-id.dto.js';
export { OAuthUpdateAuthorizationCodesDto } from './dto/o-auth-update-authorization-codes.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  OAuthDeleteAuthorizationCodeByIdResolver,
  OAuthFindAuthorizationCodeByIdResolver,
  OAuthPaginateAuthorizationCodesResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { OAuthDeleteAuthorizationCodeByIdResolver } from './resolvers/o-auth-delete-authorization-code-by-id.resolver.js';
import { OAuthFindAuthorizationCodeByIdResolver } from './resolvers/o-auth-find-authorization-code-by-id.resolver.js';
import { OAuthPaginateAuthorizationCodesResolver } from './resolvers/o-auth-paginate-authorization-codes.resolver.js';

export const OAuthAuthorizationCodeApiControllers = [];

export const OAuthAuthorizationCodeApiResolvers = [
  OAuthPaginateAuthorizationCodesResolver,
  OAuthFindAuthorizationCodeByIdResolver,
  OAuthDeleteAuthorizationCodeByIdResolver,
];
