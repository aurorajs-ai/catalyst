/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ProductionPlanningPaginateProductionOrderHeadersHandler } from '@app/production-planning/production-order-header';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderHeader.get')
export class ProductionPlanningPaginateProductionOrderHeadersResolver {
  constructor(private readonly handler: ProductionPlanningPaginateProductionOrderHeadersHandler) {}

  @Query('productionPlanningPaginateProductionOrderHeaders')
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
