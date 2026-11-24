/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import {
  SapIntegrationCreateSapPullRecordInput,
  SapIntegrationSapPullRecord,
  SapIntegrationUpdateSapPullRecordByIdInput,
  SapIntegrationUpdateSapPullRecordsInput,
} from '@api/graphql.js';
import { sapIntegrationSapPullRecordTable } from '@app/sap-integration/sap-pull-record/infrastructure/drizzle/sap-integration-drizzle-sap-pull-record.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDrizzleSapPullRecordRepository extends DrizzleCatalystRepository<
  typeof sapIntegrationSapPullRecordTable.$inferSelect,
  SapIntegrationSapPullRecord,
  SapIntegrationCreateSapPullRecordInput,
  SapIntegrationUpdateSapPullRecordByIdInput,
  SapIntegrationUpdateSapPullRecordsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = sapIntegrationSapPullRecordTable;
    this.queryKey = 'sapIntegrationSapPullRecord';
    this.aggregateName = 'SapIntegrationSapPullRecord';
  }
}
