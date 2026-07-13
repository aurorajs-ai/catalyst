/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import {
  ProductionPlanningCreateProductionCenterInput,
  ProductionPlanningProductionCenter,
} from '@api/graphql';
import { ProductionPlanningCreateProductionCenterHandler } from '@app/production-planning/production-center';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionCenter.create')
export class ProductionPlanningCreateProductionCenterResolver {
  constructor(private readonly handler: ProductionPlanningCreateProductionCenterHandler) {}

  @Mutation('productionPlanningCreateProductionCenter')
  async main(
    @Args('payload') payload: ProductionPlanningCreateProductionCenterInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProductionCenter> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
