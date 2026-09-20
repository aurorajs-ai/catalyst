/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
// 1 - export DTOs
export { OAuthApplicationClientDto } from './dto/o-auth-application-client.dto.js';
export { OAuthCreateApplicationClientDto } from './dto/o-auth-create-application-client.dto.js';
export { OAuthUpdateApplicationClientByIdDto } from './dto/o-auth-update-application-client-by-id.dto.js';
export { OAuthUpdateApplicationsClientsDto } from './dto/o-auth-update-applications-clients.dto.js';

// 2 - export controllers
export {
  OAuthCreateApplicationClientController,
  OAuthCreateApplicationsClientsController,
  OAuthDeleteApplicationClientByIdController,
  OAuthDeleteApplicationsClientsController,
  OAuthFindApplicationClientByIdController,
  OAuthFindApplicationClientController,
  OAuthGetApplicationsClientsController,
  OAuthPaginateApplicationsClientsController,
  OAuthUpdateApplicationClientByIdController,
};

// 3 - export resolvers
export {
  OAuthCreateApplicationClientResolver,
  OAuthCreateApplicationsClientsResolver,
  OAuthDeleteApplicationClientByIdResolver,
  OAuthDeleteApplicationsClientsResolver,
  OAuthFindApplicationClientByIdResolver,
  OAuthFindApplicationClientResolver,
  OAuthGetApplicationsClientsResolver,
  OAuthPaginateApplicationsClientsResolver,
  OAuthUpdateApplicationClientByIdResolver,
};

// 4 - import controllers
import { OAuthCreateApplicationClientController } from './controllers/o-auth-create-application-client.controller.js';
import { OAuthCreateApplicationsClientsController } from './controllers/o-auth-create-applications-clients.controller.js';
import { OAuthDeleteApplicationClientByIdController } from './controllers/o-auth-delete-application-client-by-id.controller.js';
import { OAuthDeleteApplicationsClientsController } from './controllers/o-auth-delete-applications-clients.controller.js';
import { OAuthFindApplicationClientByIdController } from './controllers/o-auth-find-application-client-by-id.controller.js';
import { OAuthFindApplicationClientController } from './controllers/o-auth-find-application-client.controller.js';
import { OAuthGetApplicationsClientsController } from './controllers/o-auth-get-applications-clients.controller.js';
import { OAuthPaginateApplicationsClientsController } from './controllers/o-auth-paginate-applications-clients.controller.js';
import { OAuthUpdateApplicationClientByIdController } from './controllers/o-auth-update-application-client-by-id.controller.js';

// 5 - import resolvers
import { OAuthCreateApplicationClientResolver } from './resolvers/o-auth-create-application-client.resolver.js';
import { OAuthCreateApplicationsClientsResolver } from './resolvers/o-auth-create-applications-clients.resolver.js';
import { OAuthDeleteApplicationClientByIdResolver } from './resolvers/o-auth-delete-application-client-by-id.resolver.js';
import { OAuthDeleteApplicationsClientsResolver } from './resolvers/o-auth-delete-applications-clients.resolver.js';
import { OAuthFindApplicationClientByIdResolver } from './resolvers/o-auth-find-application-client-by-id.resolver.js';
import { OAuthFindApplicationClientResolver } from './resolvers/o-auth-find-application-client.resolver.js';
import { OAuthGetApplicationsClientsResolver } from './resolvers/o-auth-get-applications-clients.resolver.js';
import { OAuthPaginateApplicationsClientsResolver } from './resolvers/o-auth-paginate-applications-clients.resolver.js';
import { OAuthUpdateApplicationClientByIdResolver } from './resolvers/o-auth-update-application-client-by-id.resolver.js';

export const OAuthApplicationClientApiControllers = [
  OAuthCreateApplicationClientController,
  OAuthCreateApplicationsClientsController,
  OAuthPaginateApplicationsClientsController,
  OAuthGetApplicationsClientsController,
  OAuthFindApplicationClientByIdController,
  OAuthFindApplicationClientController,
  OAuthUpdateApplicationClientByIdController,
  OAuthDeleteApplicationClientByIdController,
  OAuthDeleteApplicationsClientsController,
];

export const OAuthApplicationClientApiResolvers = [
  OAuthCreateApplicationClientResolver,
  OAuthCreateApplicationsClientsResolver,
  OAuthPaginateApplicationsClientsResolver,
  OAuthGetApplicationsClientsResolver,
  OAuthFindApplicationClientByIdResolver,
  OAuthFindApplicationClientResolver,
  OAuthUpdateApplicationClientByIdResolver,
  OAuthDeleteApplicationClientByIdResolver,
  OAuthDeleteApplicationsClientsResolver,
];
