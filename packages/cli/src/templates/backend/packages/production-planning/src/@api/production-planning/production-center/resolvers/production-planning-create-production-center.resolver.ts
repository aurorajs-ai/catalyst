/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.module.yaml
 */
import {
  ProductionPlanningCreateProductionCenterInput,
  ProductionPlanningProductionCenter,
} from '@api/graphql.js';
import { ProductionPlanningCreateProductionCenterHandler } from '@app/production-planning/production-center/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
