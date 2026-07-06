/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import {
  GapFinderAnalystEstimate,
  GapFinderCreateAnalystEstimateInput,
  GapFinderUpdateAnalystEstimateByIdInput,
  GapFinderUpdateAnalystEstimatesInput,
} from '@api/graphql';
import { gapFinderAnalystEstimateTable } from '@app/gap-finder/analyst-estimate';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleAnalystEstimateRepository extends DrizzleCatalystRepository<
  typeof gapFinderAnalystEstimateTable.$inferSelect,
  GapFinderAnalystEstimate,
  GapFinderCreateAnalystEstimateInput,
  GapFinderUpdateAnalystEstimateByIdInput,
  GapFinderUpdateAnalystEstimatesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderAnalystEstimateTable;
    this.queryKey = 'gapFinderAnalystEstimate';
    this.aggregateName = 'GapFinderAnalystEstimate';
  }
}
