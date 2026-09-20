/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleAuthorizationCodeRepository } from './infrastructure/drizzle/o-auth-drizzle-authorization-code.repository.js';
export { oAuthAuthorizationCodeTable } from './infrastructure/drizzle/o-auth-drizzle-authorization-code.schema.js';

// 3 - import services
import { OAuthCreateAuthorizationCodeService } from './application/create/o-auth-create-authorization-code.service.js';
import { OAuthDeleteAuthorizationCodeByIdService } from './application/delete/o-auth-delete-authorization-code-by-id.service.js';
import { OAuthDeleteAuthorizationCodesService } from './application/delete/o-auth-delete-authorization-codes.service.js';
import { OAuthFindAuthorizationCodeByIdService } from './application/find/o-auth-find-authorization-code-by-id.service.js';
import { OAuthFindAuthorizationCodeService } from './application/find/o-auth-find-authorization-code.service.js';
import { OAuthGetAuthorizationCodesService } from './application/get/o-auth-get-authorization-codes.service.js';
import { OAuthPaginateAuthorizationCodesService } from './application/paginate/o-auth-paginate-authorization-codes.service.js';
import { OAuthUpdateAuthorizationCodeByIdService } from './application/update/o-auth-update-authorization-code-by-id.service.js';

// 4 - import handlers
import { OAuthCreateAuthorizationCodeHandler } from './application/create/o-auth-create-authorization-code.handler.js';
import { OAuthDeleteAuthorizationCodeByIdHandler } from './application/delete/o-auth-delete-authorization-code-by-id.handler.js';
import { OAuthDeleteAuthorizationCodesHandler } from './application/delete/o-auth-delete-authorization-codes.handler.js';
import { OAuthFindAuthorizationCodeByIdHandler } from './application/find/o-auth-find-authorization-code-by-id.handler.js';
import { OAuthFindAuthorizationCodeHandler } from './application/find/o-auth-find-authorization-code.handler.js';
import { OAuthGetAuthorizationCodesHandler } from './application/get/o-auth-get-authorization-codes.handler.js';
import { OAuthPaginateAuthorizationCodesHandler } from './application/paginate/o-auth-paginate-authorization-codes.handler.js';
import { OAuthUpdateAuthorizationCodeByIdHandler } from './application/update/o-auth-update-authorization-code-by-id.handler.js';

// 5 - export services
export {
  OAuthCreateAuthorizationCodeService,
  OAuthDeleteAuthorizationCodeByIdService,
  OAuthDeleteAuthorizationCodesService,
  OAuthFindAuthorizationCodeByIdService,
  OAuthFindAuthorizationCodeService,
  OAuthGetAuthorizationCodesService,
  OAuthPaginateAuthorizationCodesService,
  OAuthUpdateAuthorizationCodeByIdService,
};

// 6 - export handlers
export {
  OAuthCreateAuthorizationCodeHandler,
  OAuthDeleteAuthorizationCodeByIdHandler,
  OAuthDeleteAuthorizationCodesHandler,
  OAuthFindAuthorizationCodeByIdHandler,
  OAuthFindAuthorizationCodeHandler,
  OAuthGetAuthorizationCodesHandler,
  OAuthPaginateAuthorizationCodesHandler,
  OAuthUpdateAuthorizationCodeByIdHandler,
};

export const OAuthAuthorizationCodeHandlers = [
  OAuthCreateAuthorizationCodeHandler,
  OAuthPaginateAuthorizationCodesHandler,
  OAuthGetAuthorizationCodesHandler,
  OAuthFindAuthorizationCodeByIdHandler,
  OAuthFindAuthorizationCodeHandler,
  OAuthUpdateAuthorizationCodeByIdHandler,
  OAuthDeleteAuthorizationCodeByIdHandler,
  OAuthDeleteAuthorizationCodesHandler,
];

export const OAuthAuthorizationCodeServices = [
  OAuthCreateAuthorizationCodeService,
  OAuthPaginateAuthorizationCodesService,
  OAuthGetAuthorizationCodesService,
  OAuthFindAuthorizationCodeService,
  OAuthFindAuthorizationCodeByIdService,
  OAuthUpdateAuthorizationCodeByIdService,
  OAuthDeleteAuthorizationCodeByIdService,
  OAuthDeleteAuthorizationCodesService,
];
