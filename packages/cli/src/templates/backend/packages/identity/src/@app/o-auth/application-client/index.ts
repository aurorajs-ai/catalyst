/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application-client.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleApplicationClientRepository } from './infrastructure/drizzle/o-auth-drizzle-application-client.repository.js';
export { oAuthApplicationClientTable } from './infrastructure/drizzle/o-auth-drizzle-application-client.schema.js';

// 3 - import services
import { OAuthCreateApplicationClientService } from './application/create/o-auth-create-application-client.service.js';
import { OAuthFindApplicationClientByIdService } from './application/find/o-auth-find-application-client-by-id.service.js';

// 4 - import handlers
import { OAuthCreateApplicationClientHandler } from './application/create/o-auth-create-application-client.handler.js';
import { OAuthFindApplicationClientByIdHandler } from './application/find/o-auth-find-application-client-by-id.handler.js';

// 5 - export services
export { OAuthCreateApplicationClientService, OAuthFindApplicationClientByIdService };

// 6 - export handlers
export { OAuthCreateApplicationClientHandler, OAuthFindApplicationClientByIdHandler };

export const OAuthApplicationClientHandlers = [
  OAuthCreateApplicationClientHandler,
  OAuthFindApplicationClientByIdHandler,
];

export const OAuthApplicationClientServices = [
  OAuthCreateApplicationClientService,
  OAuthFindApplicationClientByIdService,
];
