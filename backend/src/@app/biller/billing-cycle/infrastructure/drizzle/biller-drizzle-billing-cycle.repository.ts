/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import {
  BillerBillingCycle,
  BillerCreateBillingCycleInput,
  BillerUpdateBillingCycleByIdInput,
  BillerUpdateBillingCyclesInput,
} from '@api/graphql';
import { billerBillingCycleTable } from '@app/biller/billing-cycle/infrastructure/drizzle/biller-drizzle-billing-cycle.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleBillingCycleRepository extends DrizzleCatalystRepository<
  typeof billerBillingCycleTable.$inferSelect,
  BillerBillingCycle,
  BillerCreateBillingCycleInput,
  BillerUpdateBillingCycleByIdInput,
  BillerUpdateBillingCyclesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerBillingCycleTable;
    this.queryKey = 'billerBillingCycle';
    this.aggregateName = 'BillerBillingCycle';
  }
}
