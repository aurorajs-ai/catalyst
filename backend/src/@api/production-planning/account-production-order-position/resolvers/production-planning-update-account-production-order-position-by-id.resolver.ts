/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import {
  ProductionPlanningAccountProductionOrderPosition,
  ProductionPlanningUpdateAccountProductionOrderPositionByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateAccountProductionOrderPositionByIdHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.accountProductionOrderPosition.update')
export class ProductionPlanningUpdateAccountProductionOrderPositionByIdResolver {
  constructor(
    private readonly handler: ProductionPlanningUpdateAccountProductionOrderPositionByIdHandler,
  ) {}

  @Mutation('productionPlanningUpdateAccountProductionOrderPositionById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateAccountProductionOrderPositionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningAccountProductionOrderPosition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
