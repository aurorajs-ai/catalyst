/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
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
import { OAuthPaginateScopesService } from './application/paginate/o-auth-paginate-scopes.service.js';
import { OAuthUpdateScopeByIdService } from './application/update/o-auth-update-scope-by-id.service.js';

// 4 - import handlers
import { OAuthCreateScopeHandler } from './application/create/o-auth-create-scope.handler.js';
import { OAuthDeleteScopeByIdHandler } from './application/delete/o-auth-delete-scope-by-id.handler.js';
import { OAuthFindScopeByIdHandler } from './application/find/o-auth-find-scope-by-id.handler.js';
import { OAuthPaginateScopesHandler } from './application/paginate/o-auth-paginate-scopes.handler.js';
import { OAuthUpdateScopeByIdHandler } from './application/update/o-auth-update-scope-by-id.handler.js';

// 5 - export services
export {
  OAuthCreateScopeService,
  OAuthDeleteScopeByIdService,
  OAuthFindScopeByIdService,
  OAuthPaginateScopesService,
  OAuthUpdateScopeByIdService,
};

// 6 - export handlers
export {
  OAuthCreateScopeHandler,
  OAuthDeleteScopeByIdHandler,
  OAuthFindScopeByIdHandler,
  OAuthPaginateScopesHandler,
  OAuthUpdateScopeByIdHandler,
};

export const OAuthScopeHandlers = [
  OAuthCreateScopeHandler,
  OAuthPaginateScopesHandler,
  OAuthFindScopeByIdHandler,
  OAuthUpdateScopeByIdHandler,
  OAuthDeleteScopeByIdHandler,
];

export const OAuthScopeServices = [
  OAuthCreateScopeService,
  OAuthPaginateScopesService,
  OAuthFindScopeByIdService,
  OAuthUpdateScopeByIdService,
  OAuthDeleteScopeByIdService,
];
