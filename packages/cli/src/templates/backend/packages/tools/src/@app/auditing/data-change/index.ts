/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { AuditingDrizzleDataChangeRepository } from './infrastructure/drizzle/auditing-drizzle-data-change.repository.js';
export { auditingDataChangeTable } from './infrastructure/drizzle/auditing-drizzle-data-change.schema.js';

// 3 - import services
import { AuditingCountDataChangeService } from './application/count/auditing-count-data-change.service.js';
import { AuditingFindDataChangeByIdService } from './application/find/auditing-find-data-change-by-id.service.js';
import { AuditingFindDataChangeService } from './application/find/auditing-find-data-change.service.js';
import { AuditingGetDataChangesService } from './application/get/auditing-get-data-changes.service.js';
import { AuditingPaginateDataChangesService } from './application/paginate/auditing-paginate-data-changes.service.js';

// 4 - import handlers
import { AuditingCountDataChangeHandler } from './application/count/auditing-count-data-change.handler.js';
import { AuditingFindDataChangeByIdHandler } from './application/find/auditing-find-data-change-by-id.handler.js';
import { AuditingFindDataChangeHandler } from './application/find/auditing-find-data-change.handler.js';
import { AuditingGetDataChangesHandler } from './application/get/auditing-get-data-changes.handler.js';
import { AuditingPaginateDataChangesHandler } from './application/paginate/auditing-paginate-data-changes.handler.js';

// 5 - export services
export {
  AuditingCountDataChangeService,
  AuditingFindDataChangeByIdService,
  AuditingFindDataChangeService,
  AuditingGetDataChangesService,
  AuditingPaginateDataChangesService,
};

// 6 - export handlers
export {
  AuditingCountDataChangeHandler,
  AuditingFindDataChangeByIdHandler,
  AuditingFindDataChangeHandler,
  AuditingGetDataChangesHandler,
  AuditingPaginateDataChangesHandler,
};

export const AuditingDataChangeHandlers = [
  AuditingPaginateDataChangesHandler,
  AuditingGetDataChangesHandler,
  AuditingFindDataChangeByIdHandler,
  AuditingFindDataChangeHandler,
  AuditingCountDataChangeHandler,
];

export const AuditingDataChangeServices = [
  AuditingPaginateDataChangesService,
  AuditingGetDataChangesService,
  AuditingFindDataChangeService,
  AuditingFindDataChangeByIdService,
  AuditingCountDataChangeService,
];
