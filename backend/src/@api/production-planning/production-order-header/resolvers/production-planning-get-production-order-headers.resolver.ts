/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProductionOrderHeader } from '@api/graphql';
import { ProductionPlanningGetProductionOrderHeadersHandler } from '@app/production-planning/production-order-header';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderHeader.get')
export class ProductionPlanningGetProductionOrderHeadersResolver {
  constructor(private readonly handler: ProductionPlanningGetProductionOrderHeadersHandler) {}

  @Query('productionPlanningGetProductionOrderHeaders')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProductionOrderHeader[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
