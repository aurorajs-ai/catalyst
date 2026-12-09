/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
// 1 - export DTOs
export { SapIntegrationCreateSapEventLogDto } from './dto/sap-integration-create-sap-event-log.dto.js';
export { SapIntegrationSapEventLogDto } from './dto/sap-integration-sap-event-log.dto.js';
export { SapIntegrationUpdateSapEventLogByIdDto } from './dto/sap-integration-update-sap-event-log-by-id.dto.js';
export { SapIntegrationUpdateSapEventLogsDto } from './dto/sap-integration-update-sap-event-logs.dto.js';

// 2 - export controllers
export {
  SapIntegrationCreateSapEventLogController,
  SapIntegrationDeleteSapEventLogByIdController,
  SapIntegrationDeleteSapEventLogsController,
  SapIntegrationFindSapEventLogByIdController,
  SapIntegrationFindSapEventLogController,
  SapIntegrationGetSapEventLogsController,
  SapIntegrationPaginateSapEventLogsController,
  SapIntegrationUpdateSapEventLogsController,
};

// 3 - export resolvers
export {
  SapIntegrationCreateSapEventLogResolver,
  SapIntegrationDeleteSapEventLogByIdResolver,
  SapIntegrationDeleteSapEventLogsResolver,
  SapIntegrationFindSapEventLogByIdResolver,
  SapIntegrationFindSapEventLogResolver,
  SapIntegrationGetSapEventLogsResolver,
  SapIntegrationPaginateSapEventLogsResolver,
  SapIntegrationUpdateSapEventLogsResolver,
  SapIntegrationUpsertSapEventLogResolver,
};

// 4 - import controllers
import { SapIntegrationCreateSapEventLogController } from './controllers/sap-integration-create-sap-event-log.controller.js';
import { SapIntegrationDeleteSapEventLogByIdController } from './controllers/sap-integration-delete-sap-event-log-by-id.controller.js';
import { SapIntegrationDeleteSapEventLogsController } from './controllers/sap-integration-delete-sap-event-logs.controller.js';
import { SapIntegrationFindSapEventLogByIdController } from './controllers/sap-integration-find-sap-event-log-by-id.controller.js';
import { SapIntegrationFindSapEventLogController } from './controllers/sap-integration-find-sap-event-log.controller.js';
import { SapIntegrationGetSapEventLogsController } from './controllers/sap-integration-get-sap-event-logs.controller.js';
import { SapIntegrationPaginateSapEventLogsController } from './controllers/sap-integration-paginate-sap-event-logs.controller.js';
import { SapIntegrationUpdateSapEventLogsController } from './controllers/sap-integration-update-sap-event-logs.controller.js';

// 5 - import resolvers
import { SapIntegrationCreateSapEventLogResolver } from './resolvers/sap-integration-create-sap-event-log.resolver.js';
import { SapIntegrationDeleteSapEventLogByIdResolver } from './resolvers/sap-integration-delete-sap-event-log-by-id.resolver.js';
import { SapIntegrationDeleteSapEventLogsResolver } from './resolvers/sap-integration-delete-sap-event-logs.resolver.js';
import { SapIntegrationFindSapEventLogByIdResolver } from './resolvers/sap-integration-find-sap-event-log-by-id.resolver.js';
import { SapIntegrationFindSapEventLogResolver } from './resolvers/sap-integration-find-sap-event-log.resolver.js';
import { SapIntegrationGetSapEventLogsResolver } from './resolvers/sap-integration-get-sap-event-logs.resolver.js';
import { SapIntegrationPaginateSapEventLogsResolver } from './resolvers/sap-integration-paginate-sap-event-logs.resolver.js';
import { SapIntegrationUpdateSapEventLogsResolver } from './resolvers/sap-integration-update-sap-event-logs.resolver.js';
import { SapIntegrationUpsertSapEventLogResolver } from './resolvers/sap-integration-upsert-sap-event-log.resolver.js';

export const SapIntegrationSapEventLogApiControllers = [
  SapIntegrationCreateSapEventLogController,
  SapIntegrationPaginateSapEventLogsController,
  SapIntegrationGetSapEventLogsController,
  SapIntegrationFindSapEventLogByIdController,
  SapIntegrationFindSapEventLogController,
  SapIntegrationUpdateSapEventLogsController,
  SapIntegrationDeleteSapEventLogByIdController,
  SapIntegrationDeleteSapEventLogsController,
];

export const SapIntegrationSapEventLogApiResolvers = [
  SapIntegrationCreateSapEventLogResolver,
  SapIntegrationPaginateSapEventLogsResolver,
  SapIntegrationGetSapEventLogsResolver,
  SapIntegrationFindSapEventLogByIdResolver,
  SapIntegrationFindSapEventLogResolver,
  SapIntegrationUpdateSapEventLogsResolver,
  SapIntegrationUpsertSapEventLogResolver,
  SapIntegrationDeleteSapEventLogByIdResolver,
  SapIntegrationDeleteSapEventLogsResolver,
];
