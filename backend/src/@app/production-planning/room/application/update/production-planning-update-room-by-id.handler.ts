/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningRoom, ProductionPlanningUpdateRoomByIdInput } from '@api/graphql';
import {
  ProductionPlanningFindRoomByIdService,
  ProductionPlanningUpdateRoomByIdService,
} from '@app/production-planning/room';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningUpdateRoomByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ProductionPlanningUpdateRoomByIdService,
    private readonly findByIdService: ProductionPlanningFindRoomByIdService,
  ) {}

  @EmitEvent('productionPlanning.room.updated')
  @ApplySchema(ProductionPlanningRoomFieldSchema)
  async main(
    payload: ProductionPlanningUpdateRoomByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningRoom> {
    const room = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!room) {
      throw new NotFoundException(`ProductionPlanningRoom with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, room);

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
