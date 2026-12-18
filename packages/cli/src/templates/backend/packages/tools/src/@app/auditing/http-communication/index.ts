/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/http-communication.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AuditingDrizzleHttpCommunicationRepository } from './infrastructure/drizzle/auditing-drizzle-http-communication.repository.js';
export { auditingHttpCommunicationTable } from './infrastructure/drizzle/auditing-drizzle-http-communication.schema.js';

// #region AI customizations — hand-written capture functions and the recorder, kept across regens
export * from './shared/index.js';
// #endregion AI customizations

// 3 - import services
import { AuditingCountHttpCommunicationService } from './application/count/auditing-count-http-communication.service.js';
import { AuditingFindHttpCommunicationByIdService } from './application/find/auditing-find-http-communication-by-id.service.js';
import { AuditingFindHttpCommunicationService } from './application/find/auditing-find-http-communication.service.js';
import { AuditingGetHttpCommunicationsService } from './application/get/auditing-get-http-communications.service.js';
import { AuditingPaginateHttpCommunicationsService } from './application/paginate/auditing-paginate-http-communications.service.js';

// 4 - import handlers
import { AuditingCountHttpCommunicationHandler } from './application/count/auditing-count-http-communication.handler.js';
import { AuditingFindHttpCommunicationByIdHandler } from './application/find/auditing-find-http-communication-by-id.handler.js';
import { AuditingFindHttpCommunicationHandler } from './application/find/auditing-find-http-communication.handler.js';
import { AuditingGetHttpCommunicationsHandler } from './application/get/auditing-get-http-communications.handler.js';
import { AuditingPaginateHttpCommunicationsHandler } from './application/paginate/auditing-paginate-http-communications.handler.js';

// 5 - export services
export {
  AuditingCountHttpCommunicationService,
  AuditingFindHttpCommunicationByIdService,
  AuditingFindHttpCommunicationService,
  AuditingGetHttpCommunicationsService,
  AuditingPaginateHttpCommunicationsService,
};

// 6 - export handlers
export {
  AuditingCountHttpCommunicationHandler,
  AuditingFindHttpCommunicationByIdHandler,
  AuditingFindHttpCommunicationHandler,
  AuditingGetHttpCommunicationsHandler,
  AuditingPaginateHttpCommunicationsHandler,
};

export const AuditingHttpCommunicationHandlers = [
  AuditingPaginateHttpCommunicationsHandler,
  AuditingGetHttpCommunicationsHandler,
  AuditingFindHttpCommunicationByIdHandler,
  AuditingFindHttpCommunicationHandler,
  AuditingCountHttpCommunicationHandler,
];

export const AuditingHttpCommunicationServices = [
  AuditingPaginateHttpCommunicationsService,
  AuditingGetHttpCommunicationsService,
  AuditingFindHttpCommunicationService,
  AuditingFindHttpCommunicationByIdService,
  AuditingCountHttpCommunicationService,
];
