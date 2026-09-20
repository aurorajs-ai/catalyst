/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningRoom } from '@api/graphql.js';
import { ProductionPlanningDeleteRoomByIdService } from '@app/production-planning/room/application/delete/production-planning-delete-room-by-id.service.js';
import { ProductionPlanningFindRoomByIdService } from '@app/production-planning/room/application/find/production-planning-find-room-by-id.service.js';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ProductionPlanningDeleteRoomByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ProductionPlanningDeleteRoomByIdService,
    private readonly findByIdService: ProductionPlanningFindRoomByIdService,
  ) {}

  @EmitEvent('productionPlanning.room.deleted')
  @Format(ProductionPlanningRoomFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningRoom> {
    const room = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!room) {
      throw new NotFoundException(`ProductionPlanningRoom with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return room;
  }
}
