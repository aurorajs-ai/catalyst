/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningCreateProductionOrderPositionInput,
  ProductionPlanningProductionOrderPosition,
} from '@api/graphql.js';
import { ProductionPlanningCreateProductionOrderPositionHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPosition.create')
export class ProductionPlanningCreateProductionOrderPositionResolver {
  constructor(private readonly handler: ProductionPlanningCreateProductionOrderPositionHandler) {}

  @Mutation('productionPlanningCreateProductionOrderPosition')
  async main(
    @Args('payload') payload: ProductionPlanningCreateProductionOrderPositionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProductionOrderPosition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
