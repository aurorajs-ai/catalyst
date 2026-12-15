/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import {
  SapIntegrationCreateSapEventLogInput,
  SapIntegrationSapEventLog,
  SapIntegrationUpdateSapEventLogByIdInput,
  SapIntegrationUpdateSapEventLogsInput,
} from '@api/graphql.js';
import { sapIntegrationSapEventLogTable } from '@app/sap-integration/sap-event-log/infrastructure/drizzle/sap-integration-drizzle-sap-event-log.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDrizzleSapEventLogRepository extends DrizzleCatalystRepository<
  typeof sapIntegrationSapEventLogTable.$inferSelect,
  SapIntegrationSapEventLog,
  SapIntegrationCreateSapEventLogInput,
  SapIntegrationUpdateSapEventLogByIdInput,
  SapIntegrationUpdateSapEventLogsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = sapIntegrationSapEventLogTable;
    this.queryKey = 'sapIntegrationSapEventLog';
    this.aggregateName = 'SapIntegrationSapEventLog';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
