/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningUpdateEquipmentProcessByIdInput } from '@api/graphql.js';
import { ProductionPlanningDrizzleEquipmentProcessRepository } from '@app/production-planning/equipment-process/infrastructure/drizzle/production-planning-drizzle-equipment-process.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningUpdateEquipmentProcessByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentProcessRepository) {}

  async main(
    payload: ProductionPlanningUpdateEquipmentProcessByIdInput,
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
