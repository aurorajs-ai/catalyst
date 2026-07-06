/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import {
  GapFinderCreateStudyInput,
  GapFinderStudy,
  GapFinderUpdateStudiesInput,
  GapFinderUpdateStudyByIdInput,
} from '@api/graphql';
import { gapFinderStudyTable } from '@app/gap-finder/study';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleStudyRepository extends DrizzleCatalystRepository<
  typeof gapFinderStudyTable.$inferSelect,
  GapFinderStudy,
  GapFinderCreateStudyInput,
  GapFinderUpdateStudyByIdInput,
  GapFinderUpdateStudiesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderStudyTable;
    this.queryKey = 'gapFinderStudy';
    this.aggregateName = 'GapFinderStudy';
  }
}
