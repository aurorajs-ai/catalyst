/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningUpdateEquipmentFormatByIdInput } from '@api/graphql';
import { ProductionPlanningDrizzleEquipmentFormatRepository } from '@app/production-planning/equipment-format/infrastructure/drizzle/production-planning-drizzle-equipment-format.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningUpdateEquipmentFormatByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentFormatRepository) {}

  async main(
    payload: ProductionPlanningUpdateEquipmentFormatByIdInput,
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
