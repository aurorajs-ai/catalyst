/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql.js';
import { ProductionPlanningGetProductionCentersHandler } from '@app/production-planning/production-center/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionCenter.get')
export class ProductionPlanningGetProductionCentersResolver {
  constructor(private readonly handler: ProductionPlanningGetProductionCentersHandler) {}

  @Query('productionPlanningGetProductionCenters')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProductionCenter[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
