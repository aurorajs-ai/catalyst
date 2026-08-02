/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import {
  ProductionPlanningEquipment,
  ProductionPlanningUpdateEquipmentByIdInput,
} from '@api/graphql';
import {
  ProductionPlanningFindEquipmentByIdService,
  ProductionPlanningUpdateEquipmentByIdService,
} from '@app/production-planning/equipment';
import { ProductionPlanningEquipmentFieldSchema } from '@app/production-planning/equipment/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateEquipmentByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateEquipmentByIdService,
    private readonly findByIdService: ProductionPlanningFindEquipmentByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipment.updated')
  @ApplySchema(ProductionPlanningEquipmentFieldSchema)
  async main(
    payload: ProductionPlanningUpdateEquipmentByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipment> {
    const equipment = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!equipment) {
      throw new NotFoundException(`ProductionPlanningEquipment with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, equipment);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
