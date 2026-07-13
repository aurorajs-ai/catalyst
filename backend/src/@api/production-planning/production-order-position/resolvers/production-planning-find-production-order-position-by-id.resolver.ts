/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.aurora.yaml
 */
import { ProductionPlanningProductionOrderPosition } from '@api/graphql';
import { ProductionPlanningFindProductionOrderPositionByIdHandler } from '@app/production-planning/production-order-position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPosition.get')
export class ProductionPlanningFindProductionOrderPositionByIdResolver {
  constructor(private readonly handler: ProductionPlanningFindProductionOrderPositionByIdHandler) {}

  @Query('productionPlanningFindProductionOrderPositionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProductionOrderPosition> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
