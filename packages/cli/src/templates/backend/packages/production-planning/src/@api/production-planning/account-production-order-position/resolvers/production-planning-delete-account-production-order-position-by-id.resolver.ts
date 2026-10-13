/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPosition } from '@api/graphql.js';
import { ProductionPlanningDeleteAccountProductionOrderPositionByIdHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.accountProductionOrderPosition.delete')
export class ProductionPlanningDeleteAccountProductionOrderPositionByIdResolver {
  constructor(
    private readonly handler: ProductionPlanningDeleteAccountProductionOrderPositionByIdHandler,
  ) {}

  @Mutation('productionPlanningDeleteAccountProductionOrderPositionById')
  async main(
    @Args('accountId') accountId: string,
    @Args('productionOrderPositionId') productionOrderPositionId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    return await this.handler.main(accountId, productionOrderPositionId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
