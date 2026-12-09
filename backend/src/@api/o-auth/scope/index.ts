/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
 */
// 1 - export DTOs
export { OAuthScopeDto } from './dto/o-auth-scope.dto.js';
export { OAuthUpdateScopeByIdDto } from './dto/o-auth-update-scope-by-id.dto.js';
export { OAuthUpdateScopesDto } from './dto/o-auth-update-scopes.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  OAuthCreateScopeResolver,
  OAuthDeleteScopeByIdResolver,
  OAuthFindScopeByIdResolver,
  OAuthPaginateScopesResolver,
  OAuthUpdateScopeByIdResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { OAuthCreateScopeResolver } from './resolvers/o-auth-create-scope.resolver.js';
import { OAuthDeleteScopeByIdResolver } from './resolvers/o-auth-delete-scope-by-id.resolver.js';
import { OAuthFindScopeByIdResolver } from './resolvers/o-auth-find-scope-by-id.resolver.js';
import { OAuthPaginateScopesResolver } from './resolvers/o-auth-paginate-scopes.resolver.js';
import { OAuthUpdateScopeByIdResolver } from './resolvers/o-auth-update-scope-by-id.resolver.js';

export const OAuthScopeApiControllers = [];

export const OAuthScopeApiResolvers = [
  OAuthCreateScopeResolver,
  OAuthPaginateScopesResolver,
  OAuthFindScopeByIdResolver,
  OAuthUpdateScopeByIdResolver,
  OAuthDeleteScopeByIdResolver,
];
