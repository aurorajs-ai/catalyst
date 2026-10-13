/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentProcessInput,
  ProductionPlanningEquipmentProcess,
} from '@api/graphql.js';
import { ProductionPlanningDrizzleEquipmentProcessRepository } from '@app/production-planning/equipment-process/infrastructure/drizzle/production-planning-drizzle-equipment-process.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningCreateEquipmentProcessService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentProcessRepository) {}

  async main(
    payload: ProductionPlanningCreateEquipmentProcessInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: ProductionPlanningEquipmentProcess) => ({
        where: {
          equipmentId: { eq: aggregate.equipmentId },
          processId: { eq: aggregate.processId },
        },
      }),
    });
  }
}
