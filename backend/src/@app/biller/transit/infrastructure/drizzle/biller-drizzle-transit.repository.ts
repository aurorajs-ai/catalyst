/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import {
  BillerCreateTransitInput,
  BillerTransit,
  BillerUpdateTransitByIdInput,
  BillerUpdateTransitsInput,
} from '@api/graphql';
import { billerTransitTable } from '@app/biller/transit/infrastructure/drizzle/biller-drizzle-transit.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleTransitRepository extends DrizzleCatalystRepository<
  typeof billerTransitTable.$inferSelect,
  BillerTransit,
  BillerCreateTransitInput,
  BillerUpdateTransitByIdInput,
  BillerUpdateTransitsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerTransitTable;
    this.queryKey = 'billerTransit';
    this.aggregateName = 'BillerTransit';
  }
}
