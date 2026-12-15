/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationCreateSapSyncStateInput,
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStateByIdInput,
  SapIntegrationUpdateSapSyncStatesInput,
} from '@api/graphql.js';
import { sapIntegrationSapSyncStateTable } from '@app/sap-integration/sap-sync-state/infrastructure/drizzle/sap-integration-drizzle-sap-sync-state.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDrizzleSapSyncStateRepository extends DrizzleCatalystRepository<
  typeof sapIntegrationSapSyncStateTable.$inferSelect,
  SapIntegrationSapSyncState,
  SapIntegrationCreateSapSyncStateInput,
  SapIntegrationUpdateSapSyncStateByIdInput,
  SapIntegrationUpdateSapSyncStatesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = sapIntegrationSapSyncStateTable;
    this.queryKey = 'sapIntegrationSapSyncState';
    this.aggregateName = 'SapIntegrationSapSyncState';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
