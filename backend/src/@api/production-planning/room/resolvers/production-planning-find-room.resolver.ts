/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningRoom } from '@api/graphql';
import { ProductionPlanningFindRoomHandler } from '@app/production-planning/room';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.room.get')
export class ProductionPlanningFindRoomResolver {
  constructor(private readonly handler: ProductionPlanningFindRoomHandler) {}

  @Query('productionPlanningFindRoom')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningRoom> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
