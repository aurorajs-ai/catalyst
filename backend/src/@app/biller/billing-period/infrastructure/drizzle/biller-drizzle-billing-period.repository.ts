/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import {
  BillerBillingPeriod,
  BillerCreateBillingPeriodInput,
  BillerUpdateBillingPeriodByIdInput,
  BillerUpdateBillingPeriodsInput,
} from '@api/graphql';
import { billerBillingPeriodTable } from '@app/biller/billing-period/infrastructure/drizzle/biller-drizzle-billing-period.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleBillingPeriodRepository extends DrizzleCatalystRepository<
  typeof billerBillingPeriodTable.$inferSelect,
  BillerBillingPeriod,
  BillerCreateBillingPeriodInput,
  BillerUpdateBillingPeriodByIdInput,
  BillerUpdateBillingPeriodsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerBillingPeriodTable;
    this.queryKey = 'billerBillingPeriod';
    this.aggregateName = 'BillerBillingPeriod';
  }
}
