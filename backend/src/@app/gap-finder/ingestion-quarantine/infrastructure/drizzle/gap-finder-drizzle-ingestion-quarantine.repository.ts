/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderCreateIngestionQuarantineInput,
  GapFinderIngestionQuarantine,
  GapFinderUpdateIngestionQuarantineByIdInput,
  GapFinderUpdateIngestionQuarantinesInput,
} from '@api/graphql';
import { gapFinderIngestionQuarantineTable } from '@app/gap-finder/ingestion-quarantine';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleIngestionQuarantineRepository extends DrizzleCatalystRepository<
  typeof gapFinderIngestionQuarantineTable.$inferSelect,
  GapFinderIngestionQuarantine,
  GapFinderCreateIngestionQuarantineInput,
  GapFinderUpdateIngestionQuarantineByIdInput,
  GapFinderUpdateIngestionQuarantinesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderIngestionQuarantineTable;
    this.queryKey = 'gapFinderIngestionQuarantine';
    this.aggregateName = 'GapFinderIngestionQuarantine';
  }
}
