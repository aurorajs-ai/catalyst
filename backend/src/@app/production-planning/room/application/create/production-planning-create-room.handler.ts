/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningCreateRoomInput, ProductionPlanningRoom } from '@api/graphql';
import {
  ProductionPlanningCreateRoomService,
  ProductionPlanningFindRoomByIdService,
} from '@app/production-planning/room';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningCreateRoomHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ProductionPlanningCreateRoomService,
    private readonly findByIdService: ProductionPlanningFindRoomByIdService,
  ) {}

  @EmitEvent('productionPlanning.room.created')
  @ApplySchema(ProductionPlanningRoomFieldSchema)
  async main(
    payload: ProductionPlanningCreateRoomInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningRoom> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
