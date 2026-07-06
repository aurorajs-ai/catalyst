/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateAiTaskConfigsHandler } from '@app/gap-finder/ai-task-config';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiTaskConfig.get')
export class GapFinderPaginateAiTaskConfigsResolver {
  constructor(private readonly handler: GapFinderPaginateAiTaskConfigsHandler) {}

  @Query('gapFinderPaginateAiTaskConfigs')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
