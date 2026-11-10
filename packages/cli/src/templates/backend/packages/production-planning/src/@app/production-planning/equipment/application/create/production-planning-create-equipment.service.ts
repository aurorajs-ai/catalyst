/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
import { ProductionPlanningCreateEquipmentInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleEquipmentRepository } from '@app/production-planning/equipment/infrastructure/drizzle/production-planning-drizzle-equipment.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningCreateEquipmentService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentRepository) {}

  async main(
    payload: ProductionPlanningCreateEquipmentInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
