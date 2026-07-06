/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
import {
  GapFinderCreateFxRateInput,
  GapFinderFxRate,
  GapFinderUpdateFxRateByIdInput,
  GapFinderUpdateFxRatesInput,
} from '@api/graphql';
import { gapFinderFxRateTable } from '@app/gap-finder/fx-rate';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleFxRateRepository extends DrizzleCatalystRepository<
  typeof gapFinderFxRateTable.$inferSelect,
  GapFinderFxRate,
  GapFinderCreateFxRateInput,
  GapFinderUpdateFxRateByIdInput,
  GapFinderUpdateFxRatesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderFxRateTable;
    this.queryKey = 'gapFinderFxRate';
    this.aggregateName = 'GapFinderFxRate';
  }
}
