/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateProductionOrderPositionEventsHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPositionEvent.get')
export class ProductionPlanningPaginateProductionOrderPositionEventsResolver {
  constructor(
    private readonly handler: ProductionPlanningPaginateProductionOrderPositionEventsHandler,
  ) {}

  @Query('productionPlanningPaginateProductionOrderPositionEvents')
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
