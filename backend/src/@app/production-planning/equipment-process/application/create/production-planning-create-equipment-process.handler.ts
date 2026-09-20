/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import {
  ProductionPlanningCreateEquipmentProcessInput,
  ProductionPlanningEquipmentProcess,
} from '@api/graphql.js';
import { ProductionPlanningCreateEquipmentProcessService } from '@app/production-planning/equipment-process/application/create/production-planning-create-equipment-process.service.js';
import { ProductionPlanningFindEquipmentProcessByIdService } from '@app/production-planning/equipment-process/application/find/production-planning-find-equipment-process-by-id.service.js';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain/index.js';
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
  @ApplySchema({ schema: ProductionPlanningEquipmentProcessFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateEquipmentProcessInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentProcess> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.equipmentId, payload.processId, {}, handlerMeta);
  }
}
