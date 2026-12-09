/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
// 1 - export DTOs
export { SapIntegrationCreateSapSyncErrorDto } from './dto/sap-integration-create-sap-sync-error.dto.js';
export { SapIntegrationSapSyncErrorDto } from './dto/sap-integration-sap-sync-error.dto.js';
export { SapIntegrationUpdateSapSyncErrorByIdDto } from './dto/sap-integration-update-sap-sync-error-by-id.dto.js';
export { SapIntegrationUpdateSapSyncErrorsDto } from './dto/sap-integration-update-sap-sync-errors.dto.js';

// 2 - export controllers
export {
  SapIntegrationCreateSapSyncErrorController,
  SapIntegrationDeleteSapSyncErrorByIdController,
  SapIntegrationDeleteSapSyncErrorsController,
  SapIntegrationFindSapSyncErrorByIdController,
  SapIntegrationFindSapSyncErrorController,
  SapIntegrationGetSapSyncErrorsController,
  SapIntegrationPaginateSapSyncErrorsController,
  SapIntegrationUpdateSapSyncErrorsController,
};

// 3 - export resolvers
export {
  SapIntegrationCreateSapSyncErrorResolver,
  SapIntegrationDeleteSapSyncErrorByIdResolver,
  SapIntegrationDeleteSapSyncErrorsResolver,
  SapIntegrationFindSapSyncErrorByIdResolver,
  SapIntegrationFindSapSyncErrorResolver,
  SapIntegrationGetSapSyncErrorsResolver,
  SapIntegrationPaginateSapSyncErrorsResolver,
  SapIntegrationUpdateSapSyncErrorsResolver,
  SapIntegrationUpsertSapSyncErrorResolver,
};

// 4 - import controllers
import { SapIntegrationCreateSapSyncErrorController } from './controllers/sap-integration-create-sap-sync-error.controller.js';
import { SapIntegrationDeleteSapSyncErrorByIdController } from './controllers/sap-integration-delete-sap-sync-error-by-id.controller.js';
import { SapIntegrationDeleteSapSyncErrorsController } from './controllers/sap-integration-delete-sap-sync-errors.controller.js';
import { SapIntegrationFindSapSyncErrorByIdController } from './controllers/sap-integration-find-sap-sync-error-by-id.controller.js';
import { SapIntegrationFindSapSyncErrorController } from './controllers/sap-integration-find-sap-sync-error.controller.js';
import { SapIntegrationGetSapSyncErrorsController } from './controllers/sap-integration-get-sap-sync-errors.controller.js';
import { SapIntegrationPaginateSapSyncErrorsController } from './controllers/sap-integration-paginate-sap-sync-errors.controller.js';
import { SapIntegrationUpdateSapSyncErrorsController } from './controllers/sap-integration-update-sap-sync-errors.controller.js';

// 5 - import resolvers
import { SapIntegrationCreateSapSyncErrorResolver } from './resolvers/sap-integration-create-sap-sync-error.resolver.js';
import { SapIntegrationDeleteSapSyncErrorByIdResolver } from './resolvers/sap-integration-delete-sap-sync-error-by-id.resolver.js';
import { SapIntegrationDeleteSapSyncErrorsResolver } from './resolvers/sap-integration-delete-sap-sync-errors.resolver.js';
import { SapIntegrationFindSapSyncErrorByIdResolver } from './resolvers/sap-integration-find-sap-sync-error-by-id.resolver.js';
import { SapIntegrationFindSapSyncErrorResolver } from './resolvers/sap-integration-find-sap-sync-error.resolver.js';
import { SapIntegrationGetSapSyncErrorsResolver } from './resolvers/sap-integration-get-sap-sync-errors.resolver.js';
import { SapIntegrationPaginateSapSyncErrorsResolver } from './resolvers/sap-integration-paginate-sap-sync-errors.resolver.js';
import { SapIntegrationUpdateSapSyncErrorsResolver } from './resolvers/sap-integration-update-sap-sync-errors.resolver.js';
import { SapIntegrationUpsertSapSyncErrorResolver } from './resolvers/sap-integration-upsert-sap-sync-error.resolver.js';

export const SapIntegrationSapSyncErrorApiControllers = [
  SapIntegrationCreateSapSyncErrorController,
  SapIntegrationPaginateSapSyncErrorsController,
  SapIntegrationGetSapSyncErrorsController,
  SapIntegrationFindSapSyncErrorByIdController,
  SapIntegrationFindSapSyncErrorController,
  SapIntegrationUpdateSapSyncErrorsController,
  SapIntegrationDeleteSapSyncErrorByIdController,
  SapIntegrationDeleteSapSyncErrorsController,
];

export const SapIntegrationSapSyncErrorApiResolvers = [
  SapIntegrationCreateSapSyncErrorResolver,
  SapIntegrationPaginateSapSyncErrorsResolver,
  SapIntegrationGetSapSyncErrorsResolver,
  SapIntegrationFindSapSyncErrorByIdResolver,
  SapIntegrationFindSapSyncErrorResolver,
  SapIntegrationUpdateSapSyncErrorsResolver,
  SapIntegrationUpsertSapSyncErrorResolver,
  SapIntegrationDeleteSapSyncErrorByIdResolver,
  SapIntegrationDeleteSapSyncErrorsResolver,
];
