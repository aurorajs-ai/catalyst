/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import {
  GapFinderBacktestRun,
  GapFinderCreateBacktestRunInput,
  GapFinderUpdateBacktestRunByIdInput,
  GapFinderUpdateBacktestRunsInput,
} from '@api/graphql';
import { gapFinderBacktestRunTable } from '@app/gap-finder/backtest-run';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleBacktestRunRepository extends DrizzleCatalystRepository<
  typeof gapFinderBacktestRunTable.$inferSelect,
  GapFinderBacktestRun,
  GapFinderCreateBacktestRunInput,
  GapFinderUpdateBacktestRunByIdInput,
  GapFinderUpdateBacktestRunsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderBacktestRunTable;
    this.queryKey = 'gapFinderBacktestRun';
    this.aggregateName = 'GapFinderBacktestRun';
  }
}
