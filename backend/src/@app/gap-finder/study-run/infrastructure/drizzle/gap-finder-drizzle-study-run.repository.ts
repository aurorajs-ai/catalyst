/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import {
  GapFinderCreateStudyRunInput,
  GapFinderStudyRun,
  GapFinderUpdateStudyRunByIdInput,
  GapFinderUpdateStudyRunsInput,
} from '@api/graphql';
import { gapFinderStudyRunTable } from '@app/gap-finder/study-run';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleStudyRunRepository extends DrizzleCatalystRepository<
  typeof gapFinderStudyRunTable.$inferSelect,
  GapFinderStudyRun,
  GapFinderCreateStudyRunInput,
  GapFinderUpdateStudyRunByIdInput,
  GapFinderUpdateStudyRunsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderStudyRunTable;
    this.queryKey = 'gapFinderStudyRun';
    this.aggregateName = 'GapFinderStudyRun';
  }
}
