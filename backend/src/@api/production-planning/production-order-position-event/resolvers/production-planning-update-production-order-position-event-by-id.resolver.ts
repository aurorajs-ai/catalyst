/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import {
  ProductionPlanningProductionOrderPositionEvent,
  ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateProductionOrderPositionEventByIdHandler } from '@app/production-planning/production-order-position-event/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPositionEvent.update')
export class ProductionPlanningUpdateProductionOrderPositionEventByIdResolver {
  constructor(
    private readonly handler: ProductionPlanningUpdateProductionOrderPositionEventByIdHandler,
  ) {}

  @Mutation('productionPlanningUpdateProductionOrderPositionEventById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
