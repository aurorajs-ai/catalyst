/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import {
  GapFinderCreateSpecialSituationInput,
  GapFinderSpecialSituation,
  GapFinderUpdateSpecialSituationByIdInput,
  GapFinderUpdateSpecialSituationsInput,
} from '@api/graphql';
import { gapFinderSpecialSituationTable } from '@app/gap-finder/special-situation';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleSpecialSituationRepository extends DrizzleCatalystRepository<
  typeof gapFinderSpecialSituationTable.$inferSelect,
  GapFinderSpecialSituation,
  GapFinderCreateSpecialSituationInput,
  GapFinderUpdateSpecialSituationByIdInput,
  GapFinderUpdateSpecialSituationsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderSpecialSituationTable;
    this.queryKey = 'gapFinderSpecialSituation';
    this.aggregateName = 'GapFinderSpecialSituation';
  }
}
