/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import {
  BillerCreateRemittanceInput,
  BillerRemittance,
  BillerUpdateRemittanceByIdInput,
  BillerUpdateRemittancesInput,
} from '@api/graphql';
import { billerRemittanceTable } from '@app/biller/remittance/infrastructure/drizzle/biller-drizzle-remittance.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleRemittanceRepository extends DrizzleCatalystRepository<
  typeof billerRemittanceTable.$inferSelect,
  BillerRemittance,
  BillerCreateRemittanceInput,
  BillerUpdateRemittanceByIdInput,
  BillerUpdateRemittancesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerRemittanceTable;
    this.queryKey = 'billerRemittance';
    this.aggregateName = 'BillerRemittance';
  }
}
