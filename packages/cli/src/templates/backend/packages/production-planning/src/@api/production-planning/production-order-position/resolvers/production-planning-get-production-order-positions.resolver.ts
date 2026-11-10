/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningGetProductionOrderPositionsHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPosition.get')
export class ProductionPlanningGetProductionOrderPositionsResolver {
  constructor(private readonly handler: ProductionPlanningGetProductionOrderPositionsHandler) {}

  @Query('productionPlanningGetProductionOrderPositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProductionOrderPosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
