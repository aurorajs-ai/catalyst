/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun } from '@api/graphql';
import { GapFinderGetBacktestRunsHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestRun.get')
export class GapFinderGetBacktestRunsResolver {
  constructor(private readonly handler: GapFinderGetBacktestRunsHandler) {}

  @Query('gapFinderGetBacktestRuns')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderBacktestRun[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
