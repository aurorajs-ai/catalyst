/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningFindAccountProductionOrderPositionByIdHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.accountProductionOrderPosition.get')
export class ProductionPlanningFindAccountProductionOrderPositionByIdResolver {
  constructor(
    private readonly handler: ProductionPlanningFindAccountProductionOrderPositionByIdHandler,
  ) {}

  @Query('productionPlanningFindAccountProductionOrderPositionById')
  async main(
    @Args('accountId') accountId: string,
    @Args('productionOrderPositionId') productionOrderPositionId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    return await this.handler.main(accountId, productionOrderPositionId, constraint, {
      timezone,
    });
  }
}
