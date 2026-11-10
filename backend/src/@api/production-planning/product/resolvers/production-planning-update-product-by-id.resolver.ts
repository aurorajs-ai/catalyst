/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import {
  ProductionPlanningProduct,
  ProductionPlanningUpdateProductByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateProductByIdHandler } from '@app/production-planning/product/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.product.update')
export class ProductionPlanningUpdateProductByIdResolver {
  constructor(private readonly handler: ProductionPlanningUpdateProductByIdHandler) {}

  @Mutation('productionPlanningUpdateProductById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateProductByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProduct> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
