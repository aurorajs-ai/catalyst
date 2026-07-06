/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig, GapFinderCreateAiTaskConfigInput } from '@api/graphql';
import { GapFinderCreateAiTaskConfigHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiTaskConfig.create')
export class GapFinderCreateAiTaskConfigResolver {
  constructor(private readonly handler: GapFinderCreateAiTaskConfigHandler) {}

  @Mutation('gapFinderCreateAiTaskConfig')
  async main(
    @Args('payload') payload: GapFinderCreateAiTaskConfigInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiTaskConfig> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
