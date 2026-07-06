/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import {
  GapFinderCreateHistoricalPriceInput,
  GapFinderHistoricalPrice,
  GapFinderUpdateHistoricalPriceByIdInput,
  GapFinderUpdateHistoricalPricesInput,
} from '@api/graphql';
import { gapFinderHistoricalPriceTable } from '@app/gap-finder/historical-price';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleHistoricalPriceRepository extends DrizzleCatalystRepository<
  typeof gapFinderHistoricalPriceTable.$inferSelect,
  GapFinderHistoricalPrice,
  GapFinderCreateHistoricalPriceInput,
  GapFinderUpdateHistoricalPriceByIdInput,
  GapFinderUpdateHistoricalPricesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderHistoricalPriceTable;
    this.queryKey = 'gapFinderHistoricalPrice';
    this.aggregateName = 'GapFinderHistoricalPrice';
  }
}
