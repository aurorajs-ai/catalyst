/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql';
import { ProductionPlanningDrizzleEquipmentFormatRepository } from '@app/production-planning/equipment-format/infrastructure/drizzle/production-planning-drizzle-equipment-format.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetEquipmentFormatsService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentFormatRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
