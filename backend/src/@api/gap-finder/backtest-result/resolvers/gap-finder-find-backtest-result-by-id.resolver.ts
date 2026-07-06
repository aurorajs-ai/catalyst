/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import { GapFinderFindBacktestResultByIdHandler } from '@app/gap-finder/backtest-result';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestResult.get')
export class GapFinderFindBacktestResultByIdResolver {
  constructor(private readonly handler: GapFinderFindBacktestResultByIdHandler) {}

  @Query('gapFinderFindBacktestResultById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderBacktestResult> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
