/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningRoom } from '@api/graphql';
import { ProductionPlanningGetRoomsService } from '@app/production-planning/room/application/get/production-planning-get-rooms.service';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningGetRoomsHandler {
  constructor(private readonly getService: ProductionPlanningGetRoomsService) {}

  @Format(ProductionPlanningRoomFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ProductionPlanningRoom[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
