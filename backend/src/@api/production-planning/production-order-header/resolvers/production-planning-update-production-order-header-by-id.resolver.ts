/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import {
  ProductionPlanningProductionOrderHeader,
  ProductionPlanningUpdateProductionOrderHeaderByIdInput,
} from '@api/graphql';
import { ProductionPlanningUpdateProductionOrderHeaderByIdHandler } from '@app/production-planning/production-order-header';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderHeader.update')
export class ProductionPlanningUpdateProductionOrderHeaderByIdResolver {
  constructor(private readonly handler: ProductionPlanningUpdateProductionOrderHeaderByIdHandler) {}

  @Mutation('productionPlanningUpdateProductionOrderHeaderById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateProductionOrderHeaderByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProductionOrderHeader> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
