/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.aurora.yaml
 */
import {
  ProductionPlanningEquipmentFormat,
  ProductionPlanningUpdateEquipmentFormatByIdInput,
} from '@api/graphql';
import {
  ProductionPlanningFindEquipmentFormatByIdService,
  ProductionPlanningUpdateEquipmentFormatByIdService,
} from '@app/production-planning/equipment-format';
import { ProductionPlanningEquipmentFormatFieldSchema } from '@app/production-planning/equipment-format/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateEquipmentFormatByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateEquipmentFormatByIdService,
    private readonly findByIdService: ProductionPlanningFindEquipmentFormatByIdService,
  ) {}

  @EmitEvent('productionPlanning.equipmentFormat.updated')
  @ApplySchema(ProductionPlanningEquipmentFormatFieldSchema)
  async main(
    payload: ProductionPlanningUpdateEquipmentFormatByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningEquipmentFormat> {
    const equipmentFormat = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!equipmentFormat) {
      throw new NotFoundException(
        `ProductionPlanningEquipmentFormat with id: ${payload.id}, not found`,
      );
    }

    const dataToUpdate = Obj.diffAtomic(payload, equipmentFormat);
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
