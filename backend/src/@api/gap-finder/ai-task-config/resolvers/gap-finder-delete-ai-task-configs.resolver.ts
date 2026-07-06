/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig } from '@api/graphql';
import { GapFinderDeleteAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiTaskConfig.delete')
export class GapFinderDeleteAiTaskConfigsResolver {
  constructor(private readonly handler: GapFinderDeleteAiTaskConfigsHandler) {}

  @Mutation('gapFinderDeleteAiTaskConfigs')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiTaskConfig[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
