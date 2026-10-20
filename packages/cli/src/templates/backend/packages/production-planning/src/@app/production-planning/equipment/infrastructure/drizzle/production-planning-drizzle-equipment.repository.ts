/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentInput,
  ProductionPlanningEquipment,
  ProductionPlanningUpdateEquipmentByIdInput,
  ProductionPlanningUpdateEquipmentsInput,
} from '@api/graphql.js';
import { productionPlanningEquipmentProcessTable } from '@app/production-planning/equipment-process/infrastructure/drizzle/production-planning-drizzle-equipment-process.schema.js';
import { productionPlanningEquipmentTable } from '@app/production-planning/equipment/infrastructure/drizzle/production-planning-drizzle-equipment.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';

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

  // hook called after create aggregate — persists m2m pivot links (D2)
  async createdAggregateHook(
    aggregate: ProductionPlanningCreateEquipmentInput,
    model: typeof productionPlanningEquipmentTable.$inferSelect,
    createOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.processIds) && aggregate.processIds.length > 0) {
      try {
        const connection = this.getConnection(createOptions);
        await connection
          .insert(productionPlanningEquipmentProcessTable)
          .values(
            aggregate.processIds.map((processId: string) => ({ processId, equipmentId: model.id })),
          );
      } catch (error) {
        console.error('[Error] ProductionPlanningDrizzleEquipmentRepository:', error);
        throw error;
      }
    }
  }

  // hook called after update by id aggregate — reconciles m2m pivot links (D2, successor of model.$set)
  async updatedByIdAggregateHook(
    aggregate: ProductionPlanningUpdateEquipmentByIdInput,
    model: typeof productionPlanningEquipmentTable.$inferSelect,
    updateByIdOptions?: LiteralObject,
  ): Promise<void> {
    if (Array.isArray(aggregate?.processIds)) {
      try {
        const connection = this.getConnection(updateByIdOptions);
        const existingLinks = await connection.query.productionPlanningEquipmentProcess.findMany({
          where: { equipmentId: { eq: model.id } },
        });
        const existingIds = existingLinks.map((link: LiteralObject) => link.processId as string);
        const nextIds = aggregate.processIds as string[];
        const idsToAdd = nextIds.filter((id) => !existingIds.includes(id));
        const idsToRemove = existingIds.filter((id) => !nextIds.includes(id));

        if (idsToAdd.length > 0) {
          await connection
            .insert(productionPlanningEquipmentProcessTable)
            .values(idsToAdd.map((processId: string) => ({ processId, equipmentId: model.id })));
        }

        if (idsToRemove.length > 0) {
          await connection
            .delete(productionPlanningEquipmentProcessTable)
            .where(
              and(
                eq(productionPlanningEquipmentProcessTable.equipmentId, model.id),
                inArray(productionPlanningEquipmentProcessTable.processId, idsToRemove),
              ),
            );
        }
      } catch (error) {
        console.error('[Error] ProductionPlanningDrizzleEquipmentRepository:', error);
        throw error;
      }
    }
  }
}
