/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import {
  ProductionPlanningAccountProductionOrderPosition,
  ProductionPlanningCreateAccountProductionOrderPositionInput,
  ProductionPlanningUpdateAccountProductionOrderPositionByIdInput,
  ProductionPlanningUpdateAccountsProductionOrderPositionsInput,
} from '@api/graphql.js';
import { productionPlanningAccountProductionOrderPositionTable } from '@app/production-planning/account-production-order-position/infrastructure/drizzle/production-planning-drizzle-account-production-order-position.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleAccountProductionOrderPositionRepository extends DrizzleCatalystRepository<
  typeof productionPlanningAccountProductionOrderPositionTable.$inferSelect,
  ProductionPlanningAccountProductionOrderPosition,
  ProductionPlanningCreateAccountProductionOrderPositionInput,
  ProductionPlanningUpdateAccountProductionOrderPositionByIdInput,
  ProductionPlanningUpdateAccountsProductionOrderPositionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningAccountProductionOrderPositionTable;
    this.queryKey = 'productionPlanningAccountProductionOrderPosition';
    this.aggregateName = 'ProductionPlanningAccountProductionOrderPosition';
  }
}
