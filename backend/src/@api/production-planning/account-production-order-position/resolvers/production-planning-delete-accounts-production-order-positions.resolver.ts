/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql';
import { ProductionPlanningDeleteAccountsProductionOrderPositionsHandler } from '@app/production-planning/account-production-order-position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.accountProductionOrderPosition.delete')
export class ProductionPlanningDeleteAccountsProductionOrderPositionsResolver {
  constructor(
    private readonly handler: ProductionPlanningDeleteAccountsProductionOrderPositionsHandler,
  ) {}

  @Mutation('productionPlanningDeleteAccountsProductionOrderPositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
