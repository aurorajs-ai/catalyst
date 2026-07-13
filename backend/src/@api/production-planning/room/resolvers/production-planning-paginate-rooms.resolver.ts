/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ProductionPlanningPaginateRoomsHandler } from '@app/production-planning/room';
import { Auth } from '@aurora/decorators';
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
