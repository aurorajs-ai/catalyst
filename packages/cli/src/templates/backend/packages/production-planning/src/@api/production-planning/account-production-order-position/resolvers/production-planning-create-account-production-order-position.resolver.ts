/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import {
  ProductionPlanningAccountProductionOrderPosition,
  ProductionPlanningCreateAccountProductionOrderPositionInput,
} from '@api/graphql.js';
import { ProductionPlanningCreateAccountProductionOrderPositionHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.accountProductionOrderPosition.create')
export class ProductionPlanningCreateAccountProductionOrderPositionResolver {
  constructor(
    private readonly handler: ProductionPlanningCreateAccountProductionOrderPositionHandler,
  ) {}

  @Mutation('productionPlanningCreateAccountProductionOrderPosition')
  async main(
    @Args('payload') payload: ProductionPlanningCreateAccountProductionOrderPositionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
