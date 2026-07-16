/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentProcessInput,
  ProductionPlanningEquipmentProcess,
} from '@api/graphql';
import {
  ProductionPlanningCreateEquipmentProcessService,
  ProductionPlanningFindEquipmentProcessByIdService,
} from '@app/production-planning/equipment-process';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateEquipmentProcessHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateEquipmentProcessService,
    private readonly findByIdService: ProductionPlanningFindEquipmentProcessByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipmentProcess.created')
  @ApplySchema(ProductionPlanningEquipmentProcessFieldSchema)
  async main(
    payload: ProductionPlanningCreateEquipmentProcessInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentProcess> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.equipmentId, payload.processId, {}, handlerMeta);
  }
}
