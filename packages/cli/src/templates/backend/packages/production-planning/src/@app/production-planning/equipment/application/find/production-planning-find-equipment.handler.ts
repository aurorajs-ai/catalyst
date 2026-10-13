/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { ProductionPlanningEquipment } from '@api/graphql.js';
import { ProductionPlanningFindEquipmentService } from '@app/production-planning/equipment/application/find/production-planning-find-equipment.service.js';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindEquipmentHandler {
  constructor(private readonly findService: ProductionPlanningFindEquipmentService) {}

  @Format(ProductionPlanningEquipmentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipment> {
    const equipment = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!equipment) {
      throw new NotFoundException(`ProductionPlanningEquipment not found`);
    }

    return equipment;
  }
}
