/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningProductionOrderPosition,
  ProductionPlanningUpdateProductionOrderPositionByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateProductionOrderPositionByIdHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionOrderPosition.update')
export class ProductionPlanningUpdateProductionOrderPositionByIdResolver {
  constructor(
    private readonly handler: ProductionPlanningUpdateProductionOrderPositionByIdHandler,
  ) {}

  @Mutation('productionPlanningUpdateProductionOrderPositionById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateProductionOrderPositionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProductionOrderPosition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
