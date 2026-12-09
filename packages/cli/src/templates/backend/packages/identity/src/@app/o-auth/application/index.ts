/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleApplicationRepository } from './infrastructure/drizzle/o-auth-drizzle-application.repository.js';
export { oAuthApplicationTable } from './infrastructure/drizzle/o-auth-drizzle-application.schema.js';

// 3 - import services
import { OAuthCreateApplicationService } from './application/create/o-auth-create-application.service.js';
import { OAuthDeleteApplicationByIdService } from './application/delete/o-auth-delete-application-by-id.service.js';
import { OAuthFindApplicationByIdService } from './application/find/o-auth-find-application-by-id.service.js';
import { OAuthFindApplicationService } from './application/find/o-auth-find-application.service.js';
import { OAuthGetApplicationsService } from './application/get/o-auth-get-applications.service.js';
import { OAuthPaginateApplicationsService } from './application/paginate/o-auth-paginate-applications.service.js';
import { OAuthUpdateApplicationByIdService } from './application/update/o-auth-update-application-by-id.service.js';

// 4 - import handlers
import { OAuthCreateApplicationHandler } from './application/create/o-auth-create-application.handler.js';
import { OAuthDeleteApplicationByIdHandler } from './application/delete/o-auth-delete-application-by-id.handler.js';
import { OAuthFindApplicationByIdHandler } from './application/find/o-auth-find-application-by-id.handler.js';
import { OAuthFindApplicationHandler } from './application/find/o-auth-find-application.handler.js';
import { OAuthGetApplicationsHandler } from './application/get/o-auth-get-applications.handler.js';
import { OAuthPaginateApplicationsHandler } from './application/paginate/o-auth-paginate-applications.handler.js';
import { OAuthUpdateApplicationByIdHandler } from './application/update/o-auth-update-application-by-id.handler.js';

// 5 - export services
export {
  OAuthCreateApplicationService,
  OAuthDeleteApplicationByIdService,
  OAuthFindApplicationByIdService,
  OAuthFindApplicationService,
  OAuthGetApplicationsService,
  OAuthPaginateApplicationsService,
  OAuthUpdateApplicationByIdService,
};

// 6 - export handlers
export {
  OAuthCreateApplicationHandler,
  OAuthDeleteApplicationByIdHandler,
  OAuthFindApplicationByIdHandler,
  OAuthFindApplicationHandler,
  OAuthGetApplicationsHandler,
  OAuthPaginateApplicationsHandler,
  OAuthUpdateApplicationByIdHandler,
};

export const OAuthApplicationHandlers = [
  OAuthCreateApplicationHandler,
  OAuthPaginateApplicationsHandler,
  OAuthGetApplicationsHandler,
  OAuthFindApplicationByIdHandler,
  OAuthFindApplicationHandler,
  OAuthUpdateApplicationByIdHandler,
  OAuthDeleteApplicationByIdHandler,
];

export const OAuthApplicationServices = [
  OAuthCreateApplicationService,
  OAuthPaginateApplicationsService,
  OAuthGetApplicationsService,
  OAuthFindApplicationService,
  OAuthFindApplicationByIdService,
  OAuthUpdateApplicationByIdService,
  OAuthDeleteApplicationByIdService,
];
