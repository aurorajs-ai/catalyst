/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleApplicationClientRepository } from './infrastructure/drizzle/o-auth-drizzle-application-client.repository.js';
export { oAuthApplicationClientTable } from './infrastructure/drizzle/o-auth-drizzle-application-client.schema.js';

// 3 - import services
import { OAuthCreateApplicationClientService } from './application/create/o-auth-create-application-client.service.js';
import { OAuthCreateApplicationsClientsService } from './application/create/o-auth-create-applications-clients.service.js';
import { OAuthDeleteApplicationClientByIdService } from './application/delete/o-auth-delete-application-client-by-id.service.js';
import { OAuthDeleteApplicationsClientsService } from './application/delete/o-auth-delete-applications-clients.service.js';
import { OAuthFindApplicationClientByIdService } from './application/find/o-auth-find-application-client-by-id.service.js';
import { OAuthFindApplicationClientService } from './application/find/o-auth-find-application-client.service.js';
import { OAuthGetApplicationsClientsService } from './application/get/o-auth-get-applications-clients.service.js';
import { OAuthPaginateApplicationsClientsService } from './application/paginate/o-auth-paginate-applications-clients.service.js';
import { OAuthUpdateApplicationClientByIdService } from './application/update/o-auth-update-application-client-by-id.service.js';

// 4 - import handlers
import { OAuthCreateApplicationClientHandler } from './application/create/o-auth-create-application-client.handler.js';
import { OAuthCreateApplicationsClientsHandler } from './application/create/o-auth-create-applications-clients.handler.js';
import { OAuthDeleteApplicationClientByIdHandler } from './application/delete/o-auth-delete-application-client-by-id.handler.js';
import { OAuthDeleteApplicationsClientsHandler } from './application/delete/o-auth-delete-applications-clients.handler.js';
import { OAuthFindApplicationClientByIdHandler } from './application/find/o-auth-find-application-client-by-id.handler.js';
import { OAuthFindApplicationClientHandler } from './application/find/o-auth-find-application-client.handler.js';
import { OAuthGetApplicationsClientsHandler } from './application/get/o-auth-get-applications-clients.handler.js';
import { OAuthPaginateApplicationsClientsHandler } from './application/paginate/o-auth-paginate-applications-clients.handler.js';
import { OAuthUpdateApplicationClientByIdHandler } from './application/update/o-auth-update-application-client-by-id.handler.js';

// 5 - export services
export {
  OAuthCreateApplicationClientService,
  OAuthCreateApplicationsClientsService,
  OAuthDeleteApplicationClientByIdService,
  OAuthDeleteApplicationsClientsService,
  OAuthFindApplicationClientByIdService,
  OAuthFindApplicationClientService,
  OAuthGetApplicationsClientsService,
  OAuthPaginateApplicationsClientsService,
  OAuthUpdateApplicationClientByIdService,
};

// 6 - export handlers
export {
  OAuthCreateApplicationClientHandler,
  OAuthCreateApplicationsClientsHandler,
  OAuthDeleteApplicationClientByIdHandler,
  OAuthDeleteApplicationsClientsHandler,
  OAuthFindApplicationClientByIdHandler,
  OAuthFindApplicationClientHandler,
  OAuthGetApplicationsClientsHandler,
  OAuthPaginateApplicationsClientsHandler,
  OAuthUpdateApplicationClientByIdHandler,
};

export const OAuthApplicationClientHandlers = [
  OAuthCreateApplicationClientHandler,
  OAuthCreateApplicationsClientsHandler,
  OAuthPaginateApplicationsClientsHandler,
  OAuthGetApplicationsClientsHandler,
  OAuthFindApplicationClientByIdHandler,
  OAuthFindApplicationClientHandler,
  OAuthUpdateApplicationClientByIdHandler,
  OAuthDeleteApplicationClientByIdHandler,
  OAuthDeleteApplicationsClientsHandler,
];

export const OAuthApplicationClientServices = [
  OAuthCreateApplicationClientService,
  OAuthCreateApplicationsClientsService,
  OAuthPaginateApplicationsClientsService,
  OAuthGetApplicationsClientsService,
  OAuthFindApplicationClientService,
  OAuthFindApplicationClientByIdService,
  OAuthUpdateApplicationClientByIdService,
  OAuthDeleteApplicationClientByIdService,
  OAuthDeleteApplicationsClientsService,
];
