/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import { ProductionPlanningEquipmentFormat } from '@api/graphql';
import {
  ProductionPlanningDeleteEquipmentFormatByIdService,
  ProductionPlanningFindEquipmentFormatByIdService,
} from '@app/production-planning/equipment-format';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteEquipmentFormatByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteEquipmentFormatByIdService,
    private readonly findByIdService: ProductionPlanningFindEquipmentFormatByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipmentFormat.deleted')
  @Format(ProductionPlanningEquipmentFormatFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    const equipmentFormat = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!equipmentFormat) {
      throw new NotFoundException(`ProductionPlanningEquipmentFormat with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return equipmentFormat;
  }
}
