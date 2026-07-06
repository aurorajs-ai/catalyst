/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import {
  GapFinderCreatePositionInput,
  GapFinderPosition,
  GapFinderUpdatePositionByIdInput,
  GapFinderUpdatePositionsInput,
} from '@api/graphql';
import { gapFinderPositionTable } from '@app/gap-finder/position';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzlePositionRepository extends DrizzleCatalystRepository<
  typeof gapFinderPositionTable.$inferSelect,
  GapFinderPosition,
  GapFinderCreatePositionInput,
  GapFinderUpdatePositionByIdInput,
  GapFinderUpdatePositionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderPositionTable;
    this.queryKey = 'gapFinderPosition';
    this.aggregateName = 'GapFinderPosition';
  }
}
