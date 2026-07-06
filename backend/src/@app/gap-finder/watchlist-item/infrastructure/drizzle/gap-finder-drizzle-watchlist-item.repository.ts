/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import {
  GapFinderCreateWatchlistItemInput,
  GapFinderUpdateWatchlistItemByIdInput,
  GapFinderUpdateWatchlistItemsInput,
  GapFinderWatchlistItem,
} from '@api/graphql';
import { gapFinderWatchlistItemTable } from '@app/gap-finder/watchlist-item';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleWatchlistItemRepository extends DrizzleCatalystRepository<
  typeof gapFinderWatchlistItemTable.$inferSelect,
  GapFinderWatchlistItem,
  GapFinderCreateWatchlistItemInput,
  GapFinderUpdateWatchlistItemByIdInput,
  GapFinderUpdateWatchlistItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderWatchlistItemTable;
    this.queryKey = 'gapFinderWatchlistItem';
    this.aggregateName = 'GapFinderWatchlistItem';
  }
}
