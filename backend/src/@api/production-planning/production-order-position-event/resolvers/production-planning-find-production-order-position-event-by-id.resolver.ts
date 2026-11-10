/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.module.yaml
 */
import { ProductionPlanningProductionOrderPositionEvent } from '@api/graphql.js';
import { ProductionPlanningFindProductionOrderPositionEventByIdHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPositionEvent.get')
export class ProductionPlanningFindProductionOrderPositionEventByIdResolver {
  constructor(
    private readonly handler: ProductionPlanningFindProductionOrderPositionEventByIdHandler,
  ) {}

  @Query('productionPlanningFindProductionOrderPositionEventById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProductionOrderPositionEvent> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
