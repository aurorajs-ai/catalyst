/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.module.yaml
 */
import { ProductionPlanningEquipment } from '@api/graphql.js';
import { ProductionPlanningDeleteEquipmentByIdService } from '@app/production-planning/equipment/application/delete/production-planning-delete-equipment-by-id.service.js';
import { ProductionPlanningFindEquipmentByIdService } from '@app/production-planning/equipment/application/find/production-planning-find-equipment-by-id.service.js';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteEquipmentByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteEquipmentByIdService,
    private readonly findByIdService: ProductionPlanningFindEquipmentByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipment.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return equipment;
  }
}
