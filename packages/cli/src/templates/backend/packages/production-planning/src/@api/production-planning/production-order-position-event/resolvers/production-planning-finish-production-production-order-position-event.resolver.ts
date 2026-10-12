/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { ProductionPlanningUpdateProductionOrderPositionEventByIdInput } from '@api/graphql.js';
import { ProductionPlanningFinishProductionProductionOrderPositionEventHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
