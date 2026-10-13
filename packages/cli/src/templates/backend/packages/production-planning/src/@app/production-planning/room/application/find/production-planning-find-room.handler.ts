/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningRoom } from '@api/graphql.js';
import { ProductionPlanningFindRoomService } from '@app/production-planning/room/application/find/production-planning-find-room.service.js';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProductionPlanningFindRoomHandler {
  constructor(private readonly findService: ProductionPlanningFindRoomService) {}

  @Format(ProductionPlanningRoomFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningRoom> {
    const room = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!room) {
      throw new NotFoundException(`ProductionPlanningRoom not found`);
    }

    return room;
  }
}
