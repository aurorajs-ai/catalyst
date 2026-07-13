/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import {
  IamAccount,
  ProductionPlanningCreateProductionOrderPositionEventInput,
  ProductionPlanningProductionOrderPositionEvent,
} from '@api/graphql';
import { ProductionPlanningCreateProductionOrderPositionEventHandler } from '@app/production-planning/production-order-position-event';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPositionEvent.create')
export class ProductionPlanningCreateProductionOrderPositionEventResolver {
  constructor(
    private readonly handler: ProductionPlanningCreateProductionOrderPositionEventHandler,
  ) {}

  @Mutation('productionPlanningCreateProductionOrderPositionEvent')
  async main(
    @CurrentAccount() account: IamAccount,
    @Args('payload') payload: ProductionPlanningCreateProductionOrderPositionEventInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProductionOrderPositionEvent> {
    return await this.handler.main(account.id, payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
