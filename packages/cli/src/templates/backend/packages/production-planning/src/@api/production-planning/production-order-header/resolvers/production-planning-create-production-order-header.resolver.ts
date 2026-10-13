/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import {
  ProductionPlanningCreateProductionOrderHeaderInput,
  ProductionPlanningProductionOrderHeader,
} from '@api/graphql.js';
import { ProductionPlanningCreateProductionOrderHeaderHandler } from '@app/production-planning/production-order-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderHeader.create')
export class ProductionPlanningCreateProductionOrderHeaderResolver {
  constructor(private readonly handler: ProductionPlanningCreateProductionOrderHeaderHandler) {}

  @Mutation('productionPlanningCreateProductionOrderHeader')
  async main(
    @Args('payload') payload: ProductionPlanningCreateProductionOrderHeaderInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProductionOrderHeader> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
