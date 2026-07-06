/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage } from '@api/graphql';
import { GapFinderGetAiUsagesHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiUsage.get')
export class GapFinderGetAiUsagesResolver {
  constructor(private readonly handler: GapFinderGetAiUsagesHandler) {}

  @Query('gapFinderGetAiUsages')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderAiUsage[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
