/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
// 1 - export DTOs
export { AuditingHttpCommunicationDto } from './dto/auditing-http-communication.dto.js';
export { AuditingUpdateHttpCommunicationByIdDto } from './dto/auditing-update-http-communication-by-id.dto.js';
export { AuditingUpdateHttpCommunicationsDto } from './dto/auditing-update-http-communications.dto.js';

// 2 - export controllers
export {
  AuditingCountHttpCommunicationController,
  AuditingFindHttpCommunicationByIdController,
  AuditingFindHttpCommunicationController,
  AuditingGetHttpCommunicationsController,
  AuditingPaginateHttpCommunicationsController,
};

// 3 - export resolvers
export {
  AuditingCountHttpCommunicationResolver,
  AuditingFindHttpCommunicationByIdResolver,
  AuditingFindHttpCommunicationResolver,
  AuditingGetHttpCommunicationsResolver,
  AuditingPaginateHttpCommunicationsResolver,
};

// 4 - import controllers
import { AuditingCountHttpCommunicationController } from './controllers/auditing-count-http-communication.controller.js';
import { AuditingFindHttpCommunicationByIdController } from './controllers/auditing-find-http-communication-by-id.controller.js';
import { AuditingFindHttpCommunicationController } from './controllers/auditing-find-http-communication.controller.js';
import { AuditingGetHttpCommunicationsController } from './controllers/auditing-get-http-communications.controller.js';
import { AuditingPaginateHttpCommunicationsController } from './controllers/auditing-paginate-http-communications.controller.js';

// 5 - import resolvers
import { AuditingCountHttpCommunicationResolver } from './resolvers/auditing-count-http-communication.resolver.js';
import { AuditingFindHttpCommunicationByIdResolver } from './resolvers/auditing-find-http-communication-by-id.resolver.js';
import { AuditingFindHttpCommunicationResolver } from './resolvers/auditing-find-http-communication.resolver.js';
import { AuditingGetHttpCommunicationsResolver } from './resolvers/auditing-get-http-communications.resolver.js';
import { AuditingPaginateHttpCommunicationsResolver } from './resolvers/auditing-paginate-http-communications.resolver.js';

export const AuditingHttpCommunicationApiControllers = [
  AuditingPaginateHttpCommunicationsController,
  AuditingGetHttpCommunicationsController,
  AuditingFindHttpCommunicationByIdController,
  AuditingFindHttpCommunicationController,
  AuditingCountHttpCommunicationController,
];

export const AuditingHttpCommunicationApiResolvers = [
  AuditingPaginateHttpCommunicationsResolver,
  AuditingGetHttpCommunicationsResolver,
  AuditingFindHttpCommunicationByIdResolver,
  AuditingFindHttpCommunicationResolver,
  AuditingCountHttpCommunicationResolver,
];
