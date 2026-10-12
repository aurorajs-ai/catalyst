/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { IamAccount, ProductionPlanningProductionOrderPositionEvent } from '@api/graphql.js';
import { ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPositionEvent.get')
export class ProductionPlanningGetEventsByAccountProductionOrderPositionEventResolver {
  constructor(
    private readonly handler: ProductionPlanningGetEventsByAccountProductionOrderPositionEventHandler,
  ) {}

  @Query('productionPlanningGetEventsByAccountProductionOrderPositionEvent')
  async main(
    @CurrentAccount() account: IamAccount,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ProductionPlanningProductionOrderPositionEvent[]> {
    return await this.handler.main(account.id, queryStatement, constraint, {
      timezone,
    });
  }
}
