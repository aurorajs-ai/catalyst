/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleAuthorizationCodeRepository } from './infrastructure/drizzle/o-auth-drizzle-authorization-code.repository.js';
export { oAuthAuthorizationCodeTable } from './infrastructure/drizzle/o-auth-drizzle-authorization-code.schema.js';

// 3 - import services
import { OAuthCreateAuthorizationCodeService } from './application/create/o-auth-create-authorization-code.service.js';
import { OAuthDeleteAuthorizationCodeByIdService } from './application/delete/o-auth-delete-authorization-code-by-id.service.js';
import { OAuthFindAuthorizationCodeByIdService } from './application/find/o-auth-find-authorization-code-by-id.service.js';
import { OAuthPaginateAuthorizationCodesService } from './application/paginate/o-auth-paginate-authorization-codes.service.js';
import { OAuthUpdateAuthorizationCodeByIdService } from './application/update/o-auth-update-authorization-code-by-id.service.js';

// 4 - import handlers
import { OAuthCreateAuthorizationCodeHandler } from './application/create/o-auth-create-authorization-code.handler.js';
import { OAuthDeleteAuthorizationCodeByIdHandler } from './application/delete/o-auth-delete-authorization-code-by-id.handler.js';
import { OAuthFindAuthorizationCodeByIdHandler } from './application/find/o-auth-find-authorization-code-by-id.handler.js';
import { OAuthPaginateAuthorizationCodesHandler } from './application/paginate/o-auth-paginate-authorization-codes.handler.js';
import { OAuthUpdateAuthorizationCodeByIdHandler } from './application/update/o-auth-update-authorization-code-by-id.handler.js';

// 5 - export services
export {
  OAuthCreateAuthorizationCodeService,
  OAuthDeleteAuthorizationCodeByIdService,
  OAuthFindAuthorizationCodeByIdService,
  OAuthPaginateAuthorizationCodesService,
  OAuthUpdateAuthorizationCodeByIdService,
};

// 6 - export handlers
export {
  OAuthCreateAuthorizationCodeHandler,
  OAuthDeleteAuthorizationCodeByIdHandler,
  OAuthFindAuthorizationCodeByIdHandler,
  OAuthPaginateAuthorizationCodesHandler,
  OAuthUpdateAuthorizationCodeByIdHandler,
};

export const OAuthAuthorizationCodeHandlers = [
  OAuthCreateAuthorizationCodeHandler,
  OAuthPaginateAuthorizationCodesHandler,
  OAuthFindAuthorizationCodeByIdHandler,
  OAuthUpdateAuthorizationCodeByIdHandler,
  OAuthDeleteAuthorizationCodeByIdHandler,
];

export const OAuthAuthorizationCodeServices = [
  OAuthCreateAuthorizationCodeService,
  OAuthPaginateAuthorizationCodesService,
  OAuthFindAuthorizationCodeByIdService,
  OAuthUpdateAuthorizationCodeByIdService,
  OAuthDeleteAuthorizationCodeByIdService,
];
