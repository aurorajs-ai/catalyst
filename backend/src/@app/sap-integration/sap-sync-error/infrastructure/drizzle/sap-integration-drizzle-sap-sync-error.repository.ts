/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import {
  SapIntegrationCreateSapSyncErrorInput,
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorByIdInput,
  SapIntegrationUpdateSapSyncErrorsInput,
} from '@api/graphql.js';
import { sapIntegrationSapSyncErrorTable } from '@app/sap-integration/sap-sync-error/infrastructure/drizzle/sap-integration-drizzle-sap-sync-error.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDrizzleSapSyncErrorRepository extends DrizzleCatalystRepository<
  typeof sapIntegrationSapSyncErrorTable.$inferSelect,
  SapIntegrationSapSyncError,
  SapIntegrationCreateSapSyncErrorInput,
  SapIntegrationUpdateSapSyncErrorByIdInput,
  SapIntegrationUpdateSapSyncErrorsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = sapIntegrationSapSyncErrorTable;
    this.queryKey = 'sapIntegrationSapSyncError';
    this.aggregateName = 'SapIntegrationSapSyncError';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
