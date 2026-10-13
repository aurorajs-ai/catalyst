/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { ProductionPlanningEquipment } from '@api/graphql.js';
import { ProductionPlanningDrizzleEquipmentRepository } from '@app/production-planning/equipment/infrastructure/drizzle/production-planning-drizzle-equipment.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindEquipmentByIdService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipment> {
    const equipment = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return equipment;
  }
}
