/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningGetAccountsProductionOrderPositionsHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.accountProductionOrderPosition.get')
export class ProductionPlanningGetAccountsProductionOrderPositionsResolver {
  constructor(
    private readonly handler: ProductionPlanningGetAccountsProductionOrderPositionsHandler,
  ) {}

  @Query('productionPlanningGetAccountsProductionOrderPositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningAccountProductionOrderPosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
