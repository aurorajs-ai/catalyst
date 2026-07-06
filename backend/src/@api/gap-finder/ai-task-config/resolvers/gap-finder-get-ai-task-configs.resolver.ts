/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig } from '@api/graphql';
import { GapFinderGetAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiTaskConfig.get')
export class GapFinderGetAiTaskConfigsResolver {
  constructor(private readonly handler: GapFinderGetAiTaskConfigsHandler) {}

  @Query('gapFinderGetAiTaskConfigs')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderAiTaskConfig[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
