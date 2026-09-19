/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionEventInput,
  ProductionPlanningProductionOrderPositionEvent,
  ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
  ProductionPlanningUpdateProductionOrderPositionEventsInput,
} from '@api/graphql.js';
import { productionPlanningProductionOrderPositionEventTable } from '@app/production-planning/production-order-position-event/infrastructure/drizzle/production-planning-drizzle-production-order-position-event.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleProductionOrderPositionEventRepository extends DrizzleCatalystRepository<
  typeof productionPlanningProductionOrderPositionEventTable.$inferSelect,
  ProductionPlanningProductionOrderPositionEvent,
  ProductionPlanningCreateProductionOrderPositionEventInput,
  ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
  ProductionPlanningUpdateProductionOrderPositionEventsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningProductionOrderPositionEventTable;
    this.queryKey = 'productionPlanningProductionOrderPositionEvent';
    this.aggregateName = 'ProductionPlanningProductionOrderPositionEvent';
  }
}
