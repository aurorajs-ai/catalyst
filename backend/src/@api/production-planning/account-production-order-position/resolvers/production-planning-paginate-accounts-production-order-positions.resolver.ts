/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ProductionPlanningPaginateAccountsProductionOrderPositionsHandler } from '@app/production-planning/account-production-order-position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.accountProductionOrderPosition.get')
export class ProductionPlanningPaginateAccountsProductionOrderPositionsResolver {
  constructor(
    private readonly handler: ProductionPlanningPaginateAccountsProductionOrderPositionsHandler,
  ) {}

  @Query('productionPlanningPaginateAccountsProductionOrderPositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
