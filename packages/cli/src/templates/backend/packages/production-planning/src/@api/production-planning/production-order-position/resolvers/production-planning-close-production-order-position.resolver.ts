/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningCloseProductionOrderPositionHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPosition.update')
export class ProductionPlanningCloseProductionOrderPositionResolver {
  constructor(private readonly handler: ProductionPlanningCloseProductionOrderPositionHandler) {}

  @Mutation('productionPlanningCloseProductionOrderPosition')
  async main(@Args('id') id: string): Promise<boolean> {
    return await this.handler.main(id);
  }
}
