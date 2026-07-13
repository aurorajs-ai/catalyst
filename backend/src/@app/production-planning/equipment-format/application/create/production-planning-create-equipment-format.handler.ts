/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentFormatInput,
  ProductionPlanningEquipmentFormat,
} from '@api/graphql';
import {
  ProductionPlanningCreateEquipmentFormatService,
  ProductionPlanningFindEquipmentFormatByIdService,
} from '@app/production-planning/equipment-format';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateEquipmentFormatHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateEquipmentFormatService,
    private readonly findByIdService: ProductionPlanningFindEquipmentFormatByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipmentFormat.created')
  @ApplySchema(ProductionPlanningEquipmentFormatFieldSchema)
  async main(
    payload: ProductionPlanningCreateEquipmentFormatInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
