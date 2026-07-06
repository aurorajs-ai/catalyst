/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import {
  GapFinderBacktestResult,
  GapFinderCreateBacktestResultInput,
  GapFinderUpdateBacktestResultByIdInput,
  GapFinderUpdateBacktestResultsInput,
} from '@api/graphql';
import { gapFinderBacktestResultTable } from '@app/gap-finder/backtest-result';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleBacktestResultRepository extends DrizzleCatalystRepository<
  typeof gapFinderBacktestResultTable.$inferSelect,
  GapFinderBacktestResult,
  GapFinderCreateBacktestResultInput,
  GapFinderUpdateBacktestResultByIdInput,
  GapFinderUpdateBacktestResultsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderBacktestResultTable;
    this.queryKey = 'gapFinderBacktestResult';
    this.aggregateName = 'GapFinderBacktestResult';
  }
}
