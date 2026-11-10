/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { ProductionPlanningCreateProcessInput, ProductionPlanningProcess } from '@api/graphql.js';
import { ProductionPlanningCreateProcessHandler } from '@app/production-planning/process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.process.create')
export class ProductionPlanningCreateProcessResolver {
  constructor(private readonly handler: ProductionPlanningCreateProcessHandler) {}

  @Mutation('productionPlanningCreateProcess')
  async main(
    @Args('payload') payload: ProductionPlanningCreateProcessInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ProductionPlanningProcess> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
