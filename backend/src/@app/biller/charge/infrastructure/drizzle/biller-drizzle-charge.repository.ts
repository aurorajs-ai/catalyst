/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import {
  BillerCharge,
  BillerCreateChargeInput,
  BillerUpdateChargeByIdInput,
  BillerUpdateChargesInput,
} from '@api/graphql';
import { billerChargeTable } from '@app/biller/charge/infrastructure/drizzle/biller-drizzle-charge.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleChargeRepository extends DrizzleCatalystRepository<
  typeof billerChargeTable.$inferSelect,
  BillerCharge,
  BillerCreateChargeInput,
  BillerUpdateChargeByIdInput,
  BillerUpdateChargesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerChargeTable;
    this.queryKey = 'billerCharge';
    this.aggregateName = 'BillerCharge';
  }
}
