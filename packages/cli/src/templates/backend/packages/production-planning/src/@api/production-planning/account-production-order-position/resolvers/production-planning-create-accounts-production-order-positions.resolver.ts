/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningCreateAccountProductionOrderPositionInput } from '@api/graphql.js';
import { ProductionPlanningCreateAccountsProductionOrderPositionsHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.accountProductionOrderPosition.create')
export class ProductionPlanningCreateAccountsProductionOrderPositionsResolver {
  constructor(
    private readonly handler: ProductionPlanningCreateAccountsProductionOrderPositionsHandler,
  ) {}

  @Mutation('productionPlanningCreateAccountsProductionOrderPositions')
  async main(
    @Args('payload') payload: ProductionPlanningCreateAccountProductionOrderPositionInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
