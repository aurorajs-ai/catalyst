/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql';
import { ProductionPlanningGetProductionCentersHandler } from '@app/production-planning/production-center';
import { Auth } from '@aurora/decorators';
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
