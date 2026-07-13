/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentInput,
  ProductionPlanningEquipment,
  ProductionPlanningUpdateEquipmentByIdInput,
  ProductionPlanningUpdateEquipmentsInput,
} from '@api/graphql';
import { productionPlanningEquipmentTable } from '@app/production-planning/equipment';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleEquipmentRepository extends DrizzleCatalystRepository<
  typeof productionPlanningEquipmentTable.$inferSelect,
  ProductionPlanningEquipment,
  ProductionPlanningCreateEquipmentInput,
  ProductionPlanningUpdateEquipmentByIdInput,
  ProductionPlanningUpdateEquipmentsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningEquipmentTable;
    this.queryKey = 'productionPlanningEquipment';
    this.aggregateName = 'ProductionPlanningEquipment';
  }
}
