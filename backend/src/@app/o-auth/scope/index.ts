/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleScopeRepository } from './infrastructure/drizzle/o-auth-drizzle-scope.repository.js';
export { oAuthScopeTable } from './infrastructure/drizzle/o-auth-drizzle-scope.schema.js';

// 3 - import services
import { OAuthCreateScopeService } from './application/create/o-auth-create-scope.service.js';
import { OAuthDeleteScopeByIdService } from './application/delete/o-auth-delete-scope-by-id.service.js';
import { OAuthFindScopeByIdService } from './application/find/o-auth-find-scope-by-id.service.js';
import { OAuthFindScopeService } from './application/find/o-auth-find-scope.service.js';
import { OAuthGetScopesService } from './application/get/o-auth-get-scopes.service.js';
import { OAuthPaginateScopesService } from './application/paginate/o-auth-paginate-scopes.service.js';
import { OAuthUpdateScopeByIdService } from './application/update/o-auth-update-scope-by-id.service.js';

// 4 - import handlers
import { OAuthCreateScopeHandler } from './application/create/o-auth-create-scope.handler.js';
import { OAuthDeleteScopeByIdHandler } from './application/delete/o-auth-delete-scope-by-id.handler.js';
import { OAuthFindScopeByIdHandler } from './application/find/o-auth-find-scope-by-id.handler.js';
import { OAuthFindScopeHandler } from './application/find/o-auth-find-scope.handler.js';
import { OAuthGetScopesHandler } from './application/get/o-auth-get-scopes.handler.js';
import { OAuthPaginateScopesHandler } from './application/paginate/o-auth-paginate-scopes.handler.js';
import { OAuthUpdateScopeByIdHandler } from './application/update/o-auth-update-scope-by-id.handler.js';

// 5 - export services
export {
  OAuthCreateScopeService,
  OAuthDeleteScopeByIdService,
  OAuthFindScopeByIdService,
  OAuthFindScopeService,
  OAuthGetScopesService,
  OAuthPaginateScopesService,
  OAuthUpdateScopeByIdService,
};

// 6 - export handlers
export {
  OAuthCreateScopeHandler,
  OAuthDeleteScopeByIdHandler,
  OAuthFindScopeByIdHandler,
  OAuthFindScopeHandler,
  OAuthGetScopesHandler,
  OAuthPaginateScopesHandler,
  OAuthUpdateScopeByIdHandler,
};

export const OAuthScopeHandlers = [
  OAuthCreateScopeHandler,
  OAuthPaginateScopesHandler,
  OAuthGetScopesHandler,
  OAuthFindScopeByIdHandler,
  OAuthFindScopeHandler,
  OAuthUpdateScopeByIdHandler,
  OAuthDeleteScopeByIdHandler,
];

export const OAuthScopeServices = [
  OAuthCreateScopeService,
  OAuthPaginateScopesService,
  OAuthGetScopesService,
  OAuthFindScopeService,
  OAuthFindScopeByIdService,
  OAuthUpdateScopeByIdService,
  OAuthDeleteScopeByIdService,
];
