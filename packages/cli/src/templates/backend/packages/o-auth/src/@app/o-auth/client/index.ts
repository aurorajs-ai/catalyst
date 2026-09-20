/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleClientRepository } from './infrastructure/drizzle/o-auth-drizzle-client.repository.js';
export { oAuthClientTable } from './infrastructure/drizzle/o-auth-drizzle-client.schema.js';

// 3 - import services
import { OAuthCreateClientService } from './application/create/o-auth-create-client.service.js';
import { OAuthDeleteClientByIdService } from './application/delete/o-auth-delete-client-by-id.service.js';
import { OAuthFindClientByIdService } from './application/find/o-auth-find-client-by-id.service.js';
import { OAuthFindClientService } from './application/find/o-auth-find-client.service.js';
import { OAuthGetClientsService } from './application/get/o-auth-get-clients.service.js';
import { OAuthPaginateClientsService } from './application/paginate/o-auth-paginate-clients.service.js';
import { OAuthUpdateClientByIdService } from './application/update/o-auth-update-client-by-id.service.js';

// 4 - import handlers
import { OAuthCreateClientHandler } from './application/create/o-auth-create-client.handler.js';
import { OAuthDeleteClientByIdHandler } from './application/delete/o-auth-delete-client-by-id.handler.js';
import { OAuthFindClientByIdHandler } from './application/find/o-auth-find-client-by-id.handler.js';
import { OAuthFindClientHandler } from './application/find/o-auth-find-client.handler.js';
import { OAuthGetClientsHandler } from './application/get/o-auth-get-clients.handler.js';
import { OAuthPaginateClientsHandler } from './application/paginate/o-auth-paginate-clients.handler.js';
import { OAuthUpdateClientByIdHandler } from './application/update/o-auth-update-client-by-id.handler.js';

// 5 - export services
export {
  OAuthCreateClientService,
  OAuthDeleteClientByIdService,
  OAuthFindClientByIdService,
  OAuthFindClientService,
  OAuthGetClientsService,
  OAuthPaginateClientsService,
  OAuthUpdateClientByIdService,
};

// 6 - export handlers
export {
  OAuthCreateClientHandler,
  OAuthDeleteClientByIdHandler,
  OAuthFindClientByIdHandler,
  OAuthFindClientHandler,
  OAuthGetClientsHandler,
  OAuthPaginateClientsHandler,
  OAuthUpdateClientByIdHandler,
};

export const OAuthClientHandlers = [
  OAuthCreateClientHandler,
  OAuthPaginateClientsHandler,
  OAuthGetClientsHandler,
  OAuthFindClientByIdHandler,
  OAuthFindClientHandler,
  OAuthUpdateClientByIdHandler,
  OAuthDeleteClientByIdHandler,
];

export const OAuthClientServices = [
  OAuthCreateClientService,
  OAuthPaginateClientsService,
  OAuthGetClientsService,
  OAuthFindClientService,
  OAuthFindClientByIdService,
  OAuthUpdateClientByIdService,
  OAuthDeleteClientByIdService,
];
