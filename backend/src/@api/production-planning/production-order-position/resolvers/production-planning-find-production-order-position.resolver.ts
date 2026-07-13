/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningProductionOrderPosition } from '@api/graphql';
import { ProductionPlanningFindProductionOrderPositionHandler } from '@app/production-planning/production-order-position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPosition.get')
export class ProductionPlanningFindProductionOrderPositionResolver {
  constructor(private readonly handler: ProductionPlanningFindProductionOrderPositionHandler) {}

  @Query('productionPlanningFindProductionOrderPosition')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProductionOrderPosition> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
