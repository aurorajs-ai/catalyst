/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import {
  BillerBillingRunError,
  BillerCreateBillingRunErrorInput,
  BillerUpdateBillingRunErrorByIdInput,
  BillerUpdateBillingRunErrorsInput,
} from '@api/graphql';
import { billerBillingRunErrorTable } from '@app/biller/billing-run-error/infrastructure/drizzle/biller-drizzle-billing-run-error.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleBillingRunErrorRepository extends DrizzleCatalystRepository<
  typeof billerBillingRunErrorTable.$inferSelect,
  BillerBillingRunError,
  BillerCreateBillingRunErrorInput,
  BillerUpdateBillingRunErrorByIdInput,
  BillerUpdateBillingRunErrorsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerBillingRunErrorTable;
    this.queryKey = 'billerBillingRunError';
    this.aggregateName = 'BillerBillingRunError';
  }
}
