/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import { GapFinderFindBacktestResultHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestResult.get')
export class GapFinderFindBacktestResultResolver {
  constructor(private readonly handler: GapFinderFindBacktestResultHandler) {}

  @Query('gapFinderFindBacktestResult')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderBacktestResult> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
