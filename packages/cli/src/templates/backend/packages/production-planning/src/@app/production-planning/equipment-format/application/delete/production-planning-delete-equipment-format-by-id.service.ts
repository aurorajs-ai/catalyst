/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningDrizzleEquipmentFormatRepository } from '@app/production-planning/equipment-format/infrastructure/drizzle/production-planning-drizzle-equipment-format.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningDeleteEquipmentFormatByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentFormatRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const equipmentFormat = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(equipmentFormat.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
