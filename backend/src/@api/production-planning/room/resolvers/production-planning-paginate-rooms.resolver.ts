/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateRoomsHandler } from '@app/production-planning/room/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.room.get')
export class ProductionPlanningPaginateRoomsResolver {
  constructor(private readonly handler: ProductionPlanningPaginateRoomsHandler) {}

  @Query('productionPlanningPaginateRooms')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
