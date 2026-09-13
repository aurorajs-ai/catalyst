/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { ProductionPlanningEquipment } from '@api/graphql';
import { ProductionPlanningFindEquipmentByIdService } from '@app/production-planning/equipment/application/find/production-planning-find-equipment-by-id.service';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindEquipmentByIdHandler {
  constructor(private readonly findByIdService: ProductionPlanningFindEquipmentByIdService) {}

  @Format(ProductionPlanningEquipmentFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipment> {
    const equipment = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!equipment) {
      throw new NotFoundException(`ProductionPlanningEquipment with id: ${id}, not found`);
    }

    return equipment;
  }
}
