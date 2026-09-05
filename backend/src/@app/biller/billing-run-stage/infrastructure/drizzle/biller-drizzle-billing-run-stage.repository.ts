/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import {
  BillerBillingRunStage,
  BillerCreateBillingRunStageInput,
  BillerUpdateBillingRunStageByIdInput,
  BillerUpdateBillingRunStagesInput,
} from '@api/graphql';
import { billerBillingRunStageTable } from '@app/biller/billing-run-stage/infrastructure/drizzle/biller-drizzle-billing-run-stage.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleBillingRunStageRepository extends DrizzleCatalystRepository<
  typeof billerBillingRunStageTable.$inferSelect,
  BillerBillingRunStage,
  BillerCreateBillingRunStageInput,
  BillerUpdateBillingRunStageByIdInput,
  BillerUpdateBillingRunStagesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerBillingRunStageTable;
    this.queryKey = 'billerBillingRunStage';
    this.aggregateName = 'BillerBillingRunStage';
  }
}
