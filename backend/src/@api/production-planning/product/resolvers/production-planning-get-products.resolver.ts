/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql.js';
import { ProductionPlanningGetProductsHandler } from '@app/production-planning/product/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.product.get')
export class ProductionPlanningGetProductsResolver {
  constructor(private readonly handler: ProductionPlanningGetProductsHandler) {}

  @Query('productionPlanningGetProducts')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProduct[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
