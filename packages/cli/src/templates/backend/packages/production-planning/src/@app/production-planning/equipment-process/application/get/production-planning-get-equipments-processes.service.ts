/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentProcess } from '@api/graphql.js';
import { ProductionPlanningDrizzleEquipmentProcessRepository } from '@app/production-planning/equipment-process/infrastructure/drizzle/production-planning-drizzle-equipment-process.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetEquipmentsProcessesService {
  constructor(private readonly repository: ProductionPlanningDrizzleEquipmentProcessRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentProcess[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
