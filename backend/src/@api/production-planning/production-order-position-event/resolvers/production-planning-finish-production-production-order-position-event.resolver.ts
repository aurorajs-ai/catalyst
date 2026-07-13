/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { ProductionPlanningUpdateProductionOrderPositionEventByIdInput } from '@api/graphql';
import { ProductionPlanningFinishProductionProductionOrderPositionEventHandler } from '@app/production-planning/production-order-position-event';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPositionEvent.update')
export class ProductionPlanningFinishProductionProductionOrderPositionEventResolver {
  constructor(
    private readonly handler: ProductionPlanningFinishProductionProductionOrderPositionEventHandler,
  ) {}

  @Mutation('productionPlanningFinishProductionProductionOrderPositionEvent')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
