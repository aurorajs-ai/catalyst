/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import {
  GapFinderAnnualFinancial,
  GapFinderCreateAnnualFinancialInput,
  GapFinderUpdateAnnualFinancialByIdInput,
  GapFinderUpdateAnnualFinancialsInput,
} from '@api/graphql';
import { gapFinderAnnualFinancialTable } from '@app/gap-finder/annual-financial';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDrizzleAnnualFinancialRepository extends DrizzleCatalystRepository<
  typeof gapFinderAnnualFinancialTable.$inferSelect,
  GapFinderAnnualFinancial,
  GapFinderCreateAnnualFinancialInput,
  GapFinderUpdateAnnualFinancialByIdInput,
  GapFinderUpdateAnnualFinancialsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = gapFinderAnnualFinancialTable;
    this.queryKey = 'gapFinderAnnualFinancial';
    this.aggregateName = 'GapFinderAnnualFinancial';
  }
}
