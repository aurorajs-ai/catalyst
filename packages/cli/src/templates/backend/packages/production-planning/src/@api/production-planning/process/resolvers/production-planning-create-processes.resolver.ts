/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { ProductionPlanningCreateProcessInput } from '@api/graphql.js';
import { ProductionPlanningCreateProcessesHandler } from '@app/production-planning/process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('productionPlanning.process.create')
export class ProductionPlanningCreateProcessesResolver {
  constructor(private readonly handler: ProductionPlanningCreateProcessesHandler) {}

  @Mutation('productionPlanningCreateProcesses')
  async main(
    @Args('payload') payload: ProductionPlanningCreateProcessInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
