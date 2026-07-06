/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import { GapFinderGetBacktestResultsHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestResult.get')
export class GapFinderGetBacktestResultsResolver {
  constructor(private readonly handler: GapFinderGetBacktestResultsHandler) {}

  @Query('gapFinderGetBacktestResults')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderBacktestResult[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
