/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import {
  ProductionPlanningEquipmentProcess,
  ProductionPlanningUpdateEquipmentProcessByIdInput,
} from '@api/graphql';
import {
  ProductionPlanningFindEquipmentProcessByIdService,
  ProductionPlanningUpdateEquipmentProcessByIdService,
} from '@app/production-planning/equipment-process';
import { ProductionPlanningEquipmentProcessFieldSchema } from '@app/production-planning/equipment-process/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateEquipmentProcessByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateEquipmentProcessByIdService,
    private readonly findByIdService: ProductionPlanningFindEquipmentProcessByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipmentProcess.updated')
  @ApplySchema(ProductionPlanningEquipmentProcessFieldSchema)
  async main(
    payload: ProductionPlanningUpdateEquipmentProcessByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentProcess> {
    const equipmentProcess = await this.findByIdService.main(
      payload.equipmentId,
      payload.processId,
      constraint,
      handlerMeta,
    );

    if (!equipmentProcess) {
      throw new NotFoundException(
        `ProductionPlanningEquipmentProcess with equipmentId: ${payload.equipmentId}, processId: ${payload.processId}, not found`,
      );
    }

    const dataToUpdate = Obj.diffAtomic(payload, equipmentProcess);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        equipmentId: payload.equipmentId,
        processId: payload.processId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.equipmentId,
      payload.processId,
      constraint,
      handlerMeta,
    );
  }
}
