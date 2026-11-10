/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import { ProductionPlanningCreateProductInput, ProductionPlanningProduct } from '@api/graphql.js';
import { ProductionPlanningCreateProductHandler } from '@app/production-planning/product/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.product.create')
export class ProductionPlanningCreateProductResolver {
  constructor(private readonly handler: ProductionPlanningCreateProductHandler) {}

  @Mutation('productionPlanningCreateProduct')
  async main(
    @Args('payload') payload: ProductionPlanningCreateProductInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProduct> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
