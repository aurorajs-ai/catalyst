/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentFormatInput,
  ProductionPlanningEquipmentFormat,
} from '@api/graphql.js';
import { ProductionPlanningCreateEquipmentFormatService } from '@app/production-planning/equipment-format/application/create/production-planning-create-equipment-format.service.js';
import { ProductionPlanningFindEquipmentFormatByIdService } from '@app/production-planning/equipment-format/application/find/production-planning-find-equipment-format-by-id.service.js';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain/index.js';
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
  @ApplySchema({ schema: ProductionPlanningEquipmentFormatFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateEquipmentFormatInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
