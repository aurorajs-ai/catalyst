/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentProcessInput,
  ProductionPlanningEquipmentProcess,
  ProductionPlanningUpdateEquipmentProcessByIdInput,
  ProductionPlanningUpdateEquipmentsProcessesInput,
} from '@api/graphql.js';
import { productionPlanningEquipmentProcessTable } from '@app/production-planning/equipment-process/infrastructure/drizzle/production-planning-drizzle-equipment-process.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleEquipmentProcessRepository extends DrizzleCatalystRepository<
  typeof productionPlanningEquipmentProcessTable.$inferSelect,
  ProductionPlanningEquipmentProcess,
  ProductionPlanningCreateEquipmentProcessInput,
  ProductionPlanningUpdateEquipmentProcessByIdInput,
  ProductionPlanningUpdateEquipmentsProcessesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningEquipmentProcessTable;
    this.queryKey = 'productionPlanningEquipmentProcess';
    this.aggregateName = 'ProductionPlanningEquipmentProcess';
  }
}
