/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import {
  ProductionPlanningCreateEquipmentFormatInput,
  ProductionPlanningEquipmentFormat,
  ProductionPlanningUpdateEquipmentFormatByIdInput,
  ProductionPlanningUpdateEquipmentFormatsInput,
} from '@api/graphql.js';
import { productionPlanningEquipmentFormatTable } from '@app/production-planning/equipment-format/infrastructure/drizzle/production-planning-drizzle-equipment-format.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDrizzleEquipmentFormatRepository extends DrizzleCatalystRepository<
  typeof productionPlanningEquipmentFormatTable.$inferSelect,
  ProductionPlanningEquipmentFormat,
  ProductionPlanningCreateEquipmentFormatInput,
  ProductionPlanningUpdateEquipmentFormatByIdInput,
  ProductionPlanningUpdateEquipmentFormatsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = productionPlanningEquipmentFormatTable;
    this.queryKey = 'productionPlanningEquipmentFormat';
    this.aggregateName = 'ProductionPlanningEquipmentFormat';
  }
}
