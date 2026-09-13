/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql';
import { ProductionPlanningDrizzleEquipmentFormatRepository } from '@app/production-planning/equipment-format/infrastructure/drizzle/production-planning-drizzle-equipment-format.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindEquipmentFormatService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentFormatRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    const equipmentFormat = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return equipmentFormat;
  }
}
