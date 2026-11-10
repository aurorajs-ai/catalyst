/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.module.yaml
 */
import { ProductionPlanningRoom } from '@api/graphql.js';
import { ProductionPlanningFindRoomByIdService } from '@app/production-planning/room/application/find/production-planning-find-room-by-id.service.js';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindRoomByIdHandler {
  constructor(private readonly findByIdService: ProductionPlanningFindRoomByIdService) {}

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

    return room;
  }
}
