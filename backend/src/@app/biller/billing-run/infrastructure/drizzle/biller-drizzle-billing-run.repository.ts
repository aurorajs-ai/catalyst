/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import {
  BillerBillingRun,
  BillerCreateBillingRunInput,
  BillerUpdateBillingRunByIdInput,
  BillerUpdateBillingRunsInput,
} from '@api/graphql';
import { billerBillingRunTable } from '@app/biller/billing-run/infrastructure/drizzle/biller-drizzle-billing-run.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleBillingRunRepository extends DrizzleCatalystRepository<
  typeof billerBillingRunTable.$inferSelect,
  BillerBillingRun,
  BillerCreateBillingRunInput,
  BillerUpdateBillingRunByIdInput,
  BillerUpdateBillingRunsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerBillingRunTable;
    this.queryKey = 'billerBillingRun';
    this.aggregateName = 'BillerBillingRun';
  }
}
