/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import {
  ProductionPlanningCreateProductionCenterInput,
  ProductionPlanningProductionCenter,
  ProductionPlanningUpdateProductionCenterByIdInput,
  ProductionPlanningUpdateProductionCentersInput,
} from '@api/graphql.js';
import { productionPlanningProductionCenterTable } from '@app/production-planning/production-center/infrastructure/drizzle/production-planning-drizzle-production-center.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleProductionCenterRepository extends DrizzleCatalystRepository<
  typeof productionPlanningProductionCenterTable.$inferSelect,
  ProductionPlanningProductionCenter,
  ProductionPlanningCreateProductionCenterInput,
  ProductionPlanningUpdateProductionCenterByIdInput,
  ProductionPlanningUpdateProductionCentersInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningProductionCenterTable;
    this.queryKey = 'productionPlanningProductionCenter';
    this.aggregateName = 'ProductionPlanningProductionCenter';
  }
}
