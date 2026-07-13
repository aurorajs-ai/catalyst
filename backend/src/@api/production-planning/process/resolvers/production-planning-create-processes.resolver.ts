/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { ProductionPlanningCreateProcessInput } from '@api/graphql';
import { ProductionPlanningCreateProcessesHandler } from '@app/production-planning/process';
import { Auth } from '@aurora/decorators';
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
