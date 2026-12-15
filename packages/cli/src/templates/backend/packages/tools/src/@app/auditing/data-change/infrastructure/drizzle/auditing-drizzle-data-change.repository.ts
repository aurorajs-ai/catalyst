/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing/data-change.module.yaml
 */
import {
  AuditingCreateDataChangeInput,
  AuditingDataChange,
  AuditingUpdateDataChangeByIdInput,
  AuditingUpdateDataChangesInput,
} from '@api/graphql.js';
import { auditingDataChangeTable } from '@app/auditing/data-change/infrastructure/drizzle/auditing-drizzle-data-change.schema.js';
import {
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class AuditingDrizzleDataChangeRepository extends DrizzleCatalystRepository<
  typeof auditingDataChangeTable.$inferSelect,
  AuditingDataChange,
  AuditingCreateDataChangeInput,
  AuditingUpdateDataChangeByIdInput,
  AuditingUpdateDataChangesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
  ) {
    super();
    this.table = auditingDataChangeTable;
    this.queryKey = 'auditingDataChange';
    this.aggregateName = 'AuditingDataChange';
  }
}
