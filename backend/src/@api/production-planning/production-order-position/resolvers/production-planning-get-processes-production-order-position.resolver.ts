/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningProcess } from '@api/graphql';
import { ProductionPlanningGetProcessesProductionOrderPositionHandler } from '@app/production-planning/production-order-position';
import { Auth } from '@aurora/decorators';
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
