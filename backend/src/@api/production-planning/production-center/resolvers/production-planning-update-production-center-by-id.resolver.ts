/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-center.aurora.yaml
 */
import {
  ProductionPlanningProductionCenter,
  ProductionPlanningUpdateProductionCenterByIdInput,
} from '@api/graphql.js';
import { ProductionPlanningUpdateProductionCenterByIdHandler } from '@app/production-planning/production-center/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.productionCenter.update')
export class ProductionPlanningUpdateProductionCenterByIdResolver {
  constructor(private readonly handler: ProductionPlanningUpdateProductionCenterByIdHandler) {}

  @Mutation('productionPlanningUpdateProductionCenterById')
  async main(
    @Args('payload') payload: ProductionPlanningUpdateProductionCenterByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProductionCenter> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
