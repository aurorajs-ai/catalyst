/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningCreateProductionOrderPositionInput } from '@api/graphql.js';
import { ProductionPlanningCreateProductionOrderPositionsHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPosition.create')
export class ProductionPlanningCreateProductionOrderPositionsResolver {
  constructor(private readonly handler: ProductionPlanningCreateProductionOrderPositionsHandler) {}

  @Mutation('productionPlanningCreateProductionOrderPositions')
  async main(
    @Args('payload') payload: ProductionPlanningCreateProductionOrderPositionInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
