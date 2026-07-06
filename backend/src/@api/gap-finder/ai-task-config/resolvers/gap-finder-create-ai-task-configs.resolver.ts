/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderCreateAiTaskConfigInput } from '@api/graphql';
import { GapFinderCreateAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiTaskConfig.create')
export class GapFinderCreateAiTaskConfigsResolver {
  constructor(private readonly handler: GapFinderCreateAiTaskConfigsHandler) {}

  @Mutation('gapFinderCreateAiTaskConfigs')
  async main(
    @Args('payload') payload: GapFinderCreateAiTaskConfigInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
