/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningOperatorAccount } from '@api/graphql.js';
import { ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPosition.get')
export class ProductionPlanningGetOperatorAccountsProductionOrderPositionResolver {
  constructor(
    private readonly handler: ProductionPlanningGetOperatorAccountsProductionOrderPositionHandler,
  ) {}

  @Query('productionPlanningGetOperatorAccountsProductionOrderPosition')
  async main(): Promise<ProductionPlanningOperatorAccount[]> {
    return await this.handler.main();
  }
}
