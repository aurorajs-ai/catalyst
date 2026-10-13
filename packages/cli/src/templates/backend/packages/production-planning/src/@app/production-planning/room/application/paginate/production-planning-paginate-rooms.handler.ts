/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateRoomsService } from '@app/production-planning/room/application/paginate/production-planning-paginate-rooms.service.js';
import { ProductionPlanningRoomFieldSchema } from '@app/production-planning/room/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ProductionPlanningPaginateRoomsHandler {
  constructor(private readonly paginateService: ProductionPlanningPaginateRoomsService) {}

  @Format(ProductionPlanningRoomFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
