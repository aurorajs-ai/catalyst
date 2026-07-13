/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import { ProductionPlanningProductionCenter } from '@api/graphql';
import { ProductionPlanningFindProductionCenterHandler } from '@app/production-planning/production-center';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionCenter.get')
export class ProductionPlanningFindProductionCenterResolver {
  constructor(private readonly handler: ProductionPlanningFindProductionCenterHandler) {}

  @Query('productionPlanningFindProductionCenter')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProductionCenter> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
