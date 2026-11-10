/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql.js';
import { ProductionPlanningDrizzleEquipmentFormatRepository } from '@app/production-planning/equipment-format/infrastructure/drizzle/production-planning-drizzle-equipment-format.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindEquipmentFormatByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentFormatRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    const equipmentFormat = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return equipmentFormat;
  }
}
