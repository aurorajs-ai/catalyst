/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig, GapFinderUpdateAiTaskConfigsInput } from '@api/graphql';
import { GapFinderUpdateAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiTaskConfig.update')
export class GapFinderUpdateAiTaskConfigsResolver {
  constructor(private readonly handler: GapFinderUpdateAiTaskConfigsHandler) {}

  @Mutation('gapFinderUpdateAiTaskConfigs')
  async main(
    @Args('payload') payload: GapFinderUpdateAiTaskConfigsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiTaskConfig[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
