/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql.js';
import { ProductionPlanningGetProcessesProductionOrderPositionHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPosition.get')
export class ProductionPlanningGetProcessesProductionOrderPositionResolver {
  constructor(
    private readonly handler: ProductionPlanningGetProcessesProductionOrderPositionHandler,
  ) {}

  @Query('productionPlanningGetProcessesProductionOrderPosition')
  async main(
    @Args('productionOrderPositionId') productionOrderPositionId: string,
  ): Promise<ProductionPlanningProcess[]> {
    return await this.handler.main(productionOrderPositionId);
  }
}
