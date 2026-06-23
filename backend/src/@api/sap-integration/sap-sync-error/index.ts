/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
// 1 - export DTOs
export { SapIntegrationCreateSapSyncErrorDto } from './dto/sap-integration-create-sap-sync-error.dto';
export { SapIntegrationSapSyncErrorDto } from './dto/sap-integration-sap-sync-error.dto';
export { SapIntegrationUpdateSapSyncErrorByIdDto } from './dto/sap-integration-update-sap-sync-error-by-id.dto';
export { SapIntegrationUpdateSapSyncErrorsDto } from './dto/sap-integration-update-sap-sync-errors.dto';

// 2 - export controllers
export {
  SapIntegrationCreateSapSyncErrorController,
  SapIntegrationDeleteSapSyncErrorByIdController,
  SapIntegrationDeleteSapSyncErrorsController,
  SapIntegrationFindSapSyncErrorByIdController,
  SapIntegrationFindSapSyncErrorController,
  SapIntegrationGetSapSyncErrorsController,
  SapIntegrationPaginateSapSyncErrorsController,
  SapIntegrationUpdateSapSyncErrorByIdController,
  SapIntegrationUpdateSapSyncErrorsController,
  SapIntegrationUpsertSapSyncErrorController,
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
  SapIntegrationUpdateSapSyncErrorByIdResolver,
  SapIntegrationUpdateSapSyncErrorsResolver,
  SapIntegrationUpsertSapSyncErrorResolver,
};

// 4 - import controllers
import { SapIntegrationCreateSapSyncErrorController } from './controllers/sap-integration-create-sap-sync-error.controller';
import { SapIntegrationDeleteSapSyncErrorByIdController } from './controllers/sap-integration-delete-sap-sync-error-by-id.controller';
import { SapIntegrationDeleteSapSyncErrorsController } from './controllers/sap-integration-delete-sap-sync-errors.controller';
import { SapIntegrationFindSapSyncErrorByIdController } from './controllers/sap-integration-find-sap-sync-error-by-id.controller';
import { SapIntegrationFindSapSyncErrorController } from './controllers/sap-integration-find-sap-sync-error.controller';
import { SapIntegrationGetSapSyncErrorsController } from './controllers/sap-integration-get-sap-sync-errors.controller';
import { SapIntegrationPaginateSapSyncErrorsController } from './controllers/sap-integration-paginate-sap-sync-errors.controller';
import { SapIntegrationUpdateSapSyncErrorByIdController } from './controllers/sap-integration-update-sap-sync-error-by-id.controller';
import { SapIntegrationUpdateSapSyncErrorsController } from './controllers/sap-integration-update-sap-sync-errors.controller';
import { SapIntegrationUpsertSapSyncErrorController } from './controllers/sap-integration-upsert-sap-sync-error.controller';

// 5 - import resolvers
import { SapIntegrationCreateSapSyncErrorResolver } from './resolvers/sap-integration-create-sap-sync-error.resolver';
import { SapIntegrationDeleteSapSyncErrorByIdResolver } from './resolvers/sap-integration-delete-sap-sync-error-by-id.resolver';
import { SapIntegrationDeleteSapSyncErrorsResolver } from './resolvers/sap-integration-delete-sap-sync-errors.resolver';
import { SapIntegrationFindSapSyncErrorByIdResolver } from './resolvers/sap-integration-find-sap-sync-error-by-id.resolver';
import { SapIntegrationFindSapSyncErrorResolver } from './resolvers/sap-integration-find-sap-sync-error.resolver';
import { SapIntegrationGetSapSyncErrorsResolver } from './resolvers/sap-integration-get-sap-sync-errors.resolver';
import { SapIntegrationPaginateSapSyncErrorsResolver } from './resolvers/sap-integration-paginate-sap-sync-errors.resolver';
import { SapIntegrationUpdateSapSyncErrorByIdResolver } from './resolvers/sap-integration-update-sap-sync-error-by-id.resolver';
import { SapIntegrationUpdateSapSyncErrorsResolver } from './resolvers/sap-integration-update-sap-sync-errors.resolver';
import { SapIntegrationUpsertSapSyncErrorResolver } from './resolvers/sap-integration-upsert-sap-sync-error.resolver';

export const SapIntegrationSapSyncErrorApiControllers = [
  SapIntegrationCreateSapSyncErrorController,
  SapIntegrationPaginateSapSyncErrorsController,
  SapIntegrationGetSapSyncErrorsController,
  SapIntegrationFindSapSyncErrorByIdController,
  SapIntegrationFindSapSyncErrorController,
  SapIntegrationUpdateSapSyncErrorByIdController,
  SapIntegrationUpdateSapSyncErrorsController,
  SapIntegrationUpsertSapSyncErrorController,
  SapIntegrationDeleteSapSyncErrorByIdController,
  SapIntegrationDeleteSapSyncErrorsController,
];

export const SapIntegrationSapSyncErrorApiResolvers = [
  SapIntegrationCreateSapSyncErrorResolver,
  SapIntegrationPaginateSapSyncErrorsResolver,
  SapIntegrationGetSapSyncErrorsResolver,
  SapIntegrationFindSapSyncErrorByIdResolver,
  SapIntegrationFindSapSyncErrorResolver,
  SapIntegrationUpdateSapSyncErrorByIdResolver,
  SapIntegrationUpdateSapSyncErrorsResolver,
  SapIntegrationUpsertSapSyncErrorResolver,
  SapIntegrationDeleteSapSyncErrorByIdResolver,
  SapIntegrationDeleteSapSyncErrorsResolver,
];
