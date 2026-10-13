/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { ProductionPlanningRoom } from '@api/graphql.js';
import { ProductionPlanningFindRoomByIdHandler } from '@app/production-planning/room/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.room.get')
export class ProductionPlanningFindRoomByIdResolver {
  constructor(private readonly handler: ProductionPlanningFindRoomByIdHandler) {}

  @Query('productionPlanningFindRoomById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningRoom> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
