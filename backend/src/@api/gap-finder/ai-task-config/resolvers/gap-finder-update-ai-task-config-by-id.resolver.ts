/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig, GapFinderUpdateAiTaskConfigByIdInput } from '@api/graphql';
import { GapFinderUpdateAiTaskConfigByIdHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiTaskConfig.update')
export class GapFinderUpdateAiTaskConfigByIdResolver {
  constructor(private readonly handler: GapFinderUpdateAiTaskConfigByIdHandler) {}

  @Mutation('gapFinderUpdateAiTaskConfigById')
  async main(
    @Args('payload') payload: GapFinderUpdateAiTaskConfigByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiTaskConfig> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
