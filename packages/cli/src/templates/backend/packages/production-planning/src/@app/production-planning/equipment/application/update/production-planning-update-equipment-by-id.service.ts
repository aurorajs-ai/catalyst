/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { ProductionPlanningUpdateEquipmentByIdInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleEquipmentRepository } from '@app/production-planning/equipment/infrastructure/drizzle/production-planning-drizzle-equipment.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningUpdateEquipmentByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentRepository) {}

  async main(
    payload: ProductionPlanningUpdateEquipmentByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
