/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProductionOrderHeader } from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderHeaderByIdHandler } from '@app/production-planning/production-order-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderHeader.get')
export class ProductionPlanningFindProductionOrderHeaderByIdResolver {
  constructor(private readonly handler: ProductionPlanningFindProductionOrderHeaderByIdHandler) {}

  @Query('productionPlanningFindProductionOrderHeaderById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProductionOrderHeader> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
