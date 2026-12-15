/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
// 1 - export DTOs
export { AuditingDataChangeDto } from './dto/auditing-data-change.dto.js';
export { AuditingUpdateDataChangeByIdDto } from './dto/auditing-update-data-change-by-id.dto.js';
export { AuditingUpdateDataChangesDto } from './dto/auditing-update-data-changes.dto.js';

// 2 - export controllers
export {
  AuditingCountDataChangeController,
  AuditingFindDataChangeByIdController,
  AuditingFindDataChangeController,
  AuditingGetDataChangesController,
  AuditingPaginateDataChangesController,
};

// 3 - export resolvers
export {
  AuditingCountDataChangeResolver,
  AuditingFindDataChangeByIdResolver,
  AuditingFindDataChangeResolver,
  AuditingGetDataChangesResolver,
  AuditingPaginateDataChangesResolver,
};

// 4 - import controllers
import { AuditingCountDataChangeController } from './controllers/auditing-count-data-change.controller.js';
import { AuditingFindDataChangeByIdController } from './controllers/auditing-find-data-change-by-id.controller.js';
import { AuditingFindDataChangeController } from './controllers/auditing-find-data-change.controller.js';
import { AuditingGetDataChangesController } from './controllers/auditing-get-data-changes.controller.js';
import { AuditingPaginateDataChangesController } from './controllers/auditing-paginate-data-changes.controller.js';

// 5 - import resolvers
import { AuditingCountDataChangeResolver } from './resolvers/auditing-count-data-change.resolver.js';
import { AuditingFindDataChangeByIdResolver } from './resolvers/auditing-find-data-change-by-id.resolver.js';
import { AuditingFindDataChangeResolver } from './resolvers/auditing-find-data-change.resolver.js';
import { AuditingGetDataChangesResolver } from './resolvers/auditing-get-data-changes.resolver.js';
import { AuditingPaginateDataChangesResolver } from './resolvers/auditing-paginate-data-changes.resolver.js';

export const AuditingDataChangeApiControllers = [
  AuditingPaginateDataChangesController,
  AuditingGetDataChangesController,
  AuditingFindDataChangeByIdController,
  AuditingFindDataChangeController,
  AuditingCountDataChangeController,
];

export const AuditingDataChangeApiResolvers = [
  AuditingPaginateDataChangesResolver,
  AuditingGetDataChangesResolver,
  AuditingFindDataChangeByIdResolver,
  AuditingFindDataChangeResolver,
  AuditingCountDataChangeResolver,
];
