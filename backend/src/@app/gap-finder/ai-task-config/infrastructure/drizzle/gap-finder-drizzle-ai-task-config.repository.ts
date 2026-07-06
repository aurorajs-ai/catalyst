/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import {
  GapFinderAiTaskConfig,
  GapFinderCreateAiTaskConfigInput,
  GapFinderUpdateAiTaskConfigByIdInput,
  GapFinderUpdateAiTaskConfigsInput,
} from '@api/graphql';
import { gapFinderAiTaskConfigTable } from '@app/gap-finder/ai-task-config';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleAiTaskConfigRepository extends DrizzleCatalystRepository<
  typeof gapFinderAiTaskConfigTable.$inferSelect,
  GapFinderAiTaskConfig,
  GapFinderCreateAiTaskConfigInput,
  GapFinderUpdateAiTaskConfigByIdInput,
  GapFinderUpdateAiTaskConfigsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderAiTaskConfigTable;
    this.queryKey = 'gapFinderAiTaskConfig';
    this.aggregateName = 'GapFinderAiTaskConfig';
  }
}
