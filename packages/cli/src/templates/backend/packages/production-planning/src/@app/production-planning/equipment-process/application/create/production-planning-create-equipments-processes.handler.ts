/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningCreateEquipmentProcessInput } from '@api/graphql.js';
import { ProductionPlanningCreateEquipmentsProcessesService } from '@app/production-planning/equipment-process/application/create/production-planning-create-equipments-processes.service.js';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateEquipmentsProcessesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateEquipmentsProcessesService,
  ) {}

  @EmitEvent('productionPlanning.equipmentProcess.created', { returnInputPayload: true })
  @ApplySchema({ schema: ProductionPlanningEquipmentProcessFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateEquipmentProcessInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
