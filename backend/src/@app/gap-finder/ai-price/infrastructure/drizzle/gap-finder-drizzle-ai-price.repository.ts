/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import {
  GapFinderAiPrice,
  GapFinderCreateAiPriceInput,
  GapFinderUpdateAiPriceByIdInput,
  GapFinderUpdateAiPricesInput,
} from '@api/graphql';
import { gapFinderAiPriceTable } from '@app/gap-finder/ai-price';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleAiPriceRepository extends DrizzleCatalystRepository<
  typeof gapFinderAiPriceTable.$inferSelect,
  GapFinderAiPrice,
  GapFinderCreateAiPriceInput,
  GapFinderUpdateAiPriceByIdInput,
  GapFinderUpdateAiPricesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderAiPriceTable;
    this.queryKey = 'gapFinderAiPrice';
    this.aggregateName = 'GapFinderAiPrice';
  }
}
