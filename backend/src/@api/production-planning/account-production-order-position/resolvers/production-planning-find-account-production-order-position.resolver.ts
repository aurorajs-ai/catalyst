/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql';
import { ProductionPlanningFindAccountProductionOrderPositionHandler } from '@app/production-planning/account-production-order-position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.accountProductionOrderPosition.get')
export class ProductionPlanningFindAccountProductionOrderPositionResolver {
  constructor(
    private readonly handler: ProductionPlanningFindAccountProductionOrderPositionHandler,
  ) {}

  @Query('productionPlanningFindAccountProductionOrderPosition')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
