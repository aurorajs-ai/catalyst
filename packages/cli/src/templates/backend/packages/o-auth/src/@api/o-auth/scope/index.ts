/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
// 1 - export DTOs
export { OAuthCreateScopeDto } from './dto/o-auth-create-scope.dto.js';
export { OAuthScopeDto } from './dto/o-auth-scope.dto.js';
export { OAuthUpdateScopeByIdDto } from './dto/o-auth-update-scope-by-id.dto.js';
export { OAuthUpdateScopesDto } from './dto/o-auth-update-scopes.dto.js';

// 2 - export controllers
export {
  OAuthCreateScopeController,
  OAuthDeleteScopeByIdController,
  OAuthFindScopeByIdController,
  OAuthFindScopeController,
  OAuthGetScopesController,
  OAuthPaginateScopesController,
  OAuthUpdateScopeByIdController,
};

// 3 - export resolvers
export {
  OAuthCreateScopeResolver,
  OAuthDeleteScopeByIdResolver,
  OAuthFindScopeByIdResolver,
  OAuthFindScopeResolver,
  OAuthGetScopesResolver,
  OAuthPaginateScopesResolver,
  OAuthUpdateScopeByIdResolver,
};

// 4 - import controllers
import { OAuthCreateScopeController } from './controllers/o-auth-create-scope.controller.js';
import { OAuthDeleteScopeByIdController } from './controllers/o-auth-delete-scope-by-id.controller.js';
import { OAuthFindScopeByIdController } from './controllers/o-auth-find-scope-by-id.controller.js';
import { OAuthFindScopeController } from './controllers/o-auth-find-scope.controller.js';
import { OAuthGetScopesController } from './controllers/o-auth-get-scopes.controller.js';
import { OAuthPaginateScopesController } from './controllers/o-auth-paginate-scopes.controller.js';
import { OAuthUpdateScopeByIdController } from './controllers/o-auth-update-scope-by-id.controller.js';

// 5 - import resolvers
import { OAuthCreateScopeResolver } from './resolvers/o-auth-create-scope.resolver.js';
import { OAuthDeleteScopeByIdResolver } from './resolvers/o-auth-delete-scope-by-id.resolver.js';
import { OAuthFindScopeByIdResolver } from './resolvers/o-auth-find-scope-by-id.resolver.js';
import { OAuthFindScopeResolver } from './resolvers/o-auth-find-scope.resolver.js';
import { OAuthGetScopesResolver } from './resolvers/o-auth-get-scopes.resolver.js';
import { OAuthPaginateScopesResolver } from './resolvers/o-auth-paginate-scopes.resolver.js';
import { OAuthUpdateScopeByIdResolver } from './resolvers/o-auth-update-scope-by-id.resolver.js';

export const OAuthScopeApiControllers = [
  OAuthCreateScopeController,
  OAuthPaginateScopesController,
  OAuthGetScopesController,
  OAuthFindScopeByIdController,
  OAuthFindScopeController,
  OAuthUpdateScopeByIdController,
  OAuthDeleteScopeByIdController,
];

export const OAuthScopeApiResolvers = [
  OAuthCreateScopeResolver,
  OAuthPaginateScopesResolver,
  OAuthGetScopesResolver,
  OAuthFindScopeByIdResolver,
  OAuthFindScopeResolver,
  OAuthUpdateScopeByIdResolver,
  OAuthDeleteScopeByIdResolver,
];
