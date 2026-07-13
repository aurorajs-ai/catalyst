/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { ProductionPlanningProduct } from '@api/graphql';
import { ProductionPlanningFindProductHandler } from '@app/production-planning/product';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.product.get')
export class ProductionPlanningFindProductResolver {
  constructor(private readonly handler: ProductionPlanningFindProductHandler) {}

  @Query('productionPlanningFindProduct')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProduct> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
