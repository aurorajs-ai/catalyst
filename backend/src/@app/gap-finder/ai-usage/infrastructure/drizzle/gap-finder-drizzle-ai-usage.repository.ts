/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import {
  GapFinderAiUsage,
  GapFinderCreateAiUsageInput,
  GapFinderUpdateAiUsageByIdInput,
  GapFinderUpdateAiUsagesInput,
} from '@api/graphql';
import { gapFinderAiUsageTable } from '@app/gap-finder/ai-usage';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleAiUsageRepository extends DrizzleCatalystRepository<
  typeof gapFinderAiUsageTable.$inferSelect,
  GapFinderAiUsage,
  GapFinderCreateAiUsageInput,
  GapFinderUpdateAiUsageByIdInput,
  GapFinderUpdateAiUsagesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderAiUsageTable;
    this.queryKey = 'gapFinderAiUsage';
    this.aggregateName = 'GapFinderAiUsage';
  }
}
