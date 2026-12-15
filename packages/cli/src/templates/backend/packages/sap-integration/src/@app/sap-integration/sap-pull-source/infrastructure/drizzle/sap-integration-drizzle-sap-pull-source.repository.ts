/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationCreateSapPullSourceInput,
  SapIntegrationSapPullSource,
  SapIntegrationUpdateSapPullSourceByIdInput,
  SapIntegrationUpdateSapPullSourcesInput,
} from '@api/graphql.js';
import { sapIntegrationSapPullSourceTable } from '@app/sap-integration/sap-pull-source/infrastructure/drizzle/sap-integration-drizzle-sap-pull-source.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class SapIntegrationDrizzleSapPullSourceRepository extends DrizzleCatalystRepository<
  typeof sapIntegrationSapPullSourceTable.$inferSelect,
  SapIntegrationSapPullSource,
  SapIntegrationCreateSapPullSourceInput,
  SapIntegrationUpdateSapPullSourceByIdInput,
  SapIntegrationUpdateSapPullSourcesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = sapIntegrationSapPullSourceTable;
    this.queryKey = 'sapIntegrationSapPullSource';
    this.aggregateName = 'SapIntegrationSapPullSource';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
