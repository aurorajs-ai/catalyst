/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import {
  ProductionPlanningCreateProductionOrderHeaderInput,
  ProductionPlanningProductionOrderHeader,
  ProductionPlanningUpdateProductionOrderHeaderByIdInput,
  ProductionPlanningUpdateProductionOrderHeadersInput,
} from '@api/graphql.js';
import { productionPlanningProductionOrderHeaderTable } from '@app/production-planning/production-order-header/infrastructure/drizzle/production-planning-drizzle-production-order-header.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleProductionOrderHeaderRepository extends DrizzleCatalystRepository<
  typeof productionPlanningProductionOrderHeaderTable.$inferSelect,
  ProductionPlanningProductionOrderHeader,
  ProductionPlanningCreateProductionOrderHeaderInput,
  ProductionPlanningUpdateProductionOrderHeaderByIdInput,
  ProductionPlanningUpdateProductionOrderHeadersInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningProductionOrderHeaderTable;
    this.queryKey = 'productionPlanningProductionOrderHeader';
    this.aggregateName = 'ProductionPlanningProductionOrderHeader';
  }
}
