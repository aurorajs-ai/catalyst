/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import {
  GapFinderCreateTickerHistoryInput,
  GapFinderTickerHistory,
  GapFinderUpdateTickerHistoriesInput,
  GapFinderUpdateTickerHistoryByIdInput,
} from '@api/graphql';
import { gapFinderTickerHistoryTable } from '@app/gap-finder/ticker-history';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleTickerHistoryRepository extends DrizzleCatalystRepository<
  typeof gapFinderTickerHistoryTable.$inferSelect,
  GapFinderTickerHistory,
  GapFinderCreateTickerHistoryInput,
  GapFinderUpdateTickerHistoryByIdInput,
  GapFinderUpdateTickerHistoriesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderTickerHistoryTable;
    this.queryKey = 'gapFinderTickerHistory';
    this.aggregateName = 'GapFinderTickerHistory';
  }
}
