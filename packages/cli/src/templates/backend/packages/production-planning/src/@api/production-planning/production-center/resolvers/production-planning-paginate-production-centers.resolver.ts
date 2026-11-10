/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ProductionPlanningPaginateProductionCentersHandler } from '@app/production-planning/production-center/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionCenter.get')
export class ProductionPlanningPaginateProductionCentersResolver {
  constructor(private readonly handler: ProductionPlanningPaginateProductionCentersHandler) {}

  @Query('productionPlanningPaginateProductionCenters')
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
