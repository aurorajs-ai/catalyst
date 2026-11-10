/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.module.yaml
 */
import { ProductionPlanningCreateRoomInput, ProductionPlanningRoom } from '@api/graphql.js';
import { ProductionPlanningCreateRoomService } from '@app/production-planning/room/application/create/production-planning-create-room.service.js';
import { ProductionPlanningFindRoomByIdService } from '@app/production-planning/room/application/find/production-planning-find-room-by-id.service.js';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain/index.js';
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
  @ApplySchema({ schema: ProductionPlanningRoomFieldSchema, operation: 'create' })
  async main(
    payload: ProductionPlanningCreateRoomInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningRoom> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
