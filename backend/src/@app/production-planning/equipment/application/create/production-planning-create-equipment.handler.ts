/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import { ProductionPlanningCreateEquipmentInput, ProductionPlanningEquipment } from '@api/graphql';
import {
  ProductionPlanningCreateEquipmentService,
  ProductionPlanningFindEquipmentByIdService,
} from '@app/production-planning/equipment';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateEquipmentHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateEquipmentService,
    private readonly findByIdService: ProductionPlanningFindEquipmentByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipment.created')
  @ApplySchema(ProductionPlanningEquipmentFieldSchema)
  async main(
    payload: ProductionPlanningCreateEquipmentInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipment> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
