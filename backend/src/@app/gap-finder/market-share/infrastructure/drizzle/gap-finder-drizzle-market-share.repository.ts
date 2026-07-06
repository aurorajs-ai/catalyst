/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import {
  GapFinderCreateMarketShareInput,
  GapFinderMarketShare,
  GapFinderUpdateMarketShareByIdInput,
  GapFinderUpdateMarketSharesInput,
} from '@api/graphql';
import { gapFinderMarketShareTable } from '@app/gap-finder/market-share';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleMarketShareRepository extends DrizzleCatalystRepository<
  typeof gapFinderMarketShareTable.$inferSelect,
  GapFinderMarketShare,
  GapFinderCreateMarketShareInput,
  GapFinderUpdateMarketShareByIdInput,
  GapFinderUpdateMarketSharesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderMarketShareTable;
    this.queryKey = 'gapFinderMarketShare';
    this.aggregateName = 'GapFinderMarketShare';
  }
}
