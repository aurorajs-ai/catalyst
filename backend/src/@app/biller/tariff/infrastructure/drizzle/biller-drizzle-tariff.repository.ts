/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import {
  BillerCreateTariffInput,
  BillerTariff,
  BillerUpdateTariffByIdInput,
  BillerUpdateTariffsInput,
} from '@api/graphql';
import { billerTariffTable } from '@app/biller/tariff/infrastructure/drizzle/biller-drizzle-tariff.schema';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BillerDrizzleTariffRepository extends DrizzleCatalystRepository<
  typeof billerTariffTable.$inferSelect,
  BillerTariff,
  BillerCreateTariffInput,
  BillerUpdateTariffByIdInput,
  BillerUpdateTariffsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = billerTariffTable;
    this.queryKey = 'billerTariff';
    this.aggregateName = 'BillerTariff';
  }
}
