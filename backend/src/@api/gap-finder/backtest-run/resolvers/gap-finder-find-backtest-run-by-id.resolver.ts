/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun } from '@api/graphql';
import { GapFinderFindBacktestRunByIdHandler } from '@app/gap-finder/backtest-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.backtestRun.get')
export class GapFinderFindBacktestRunByIdResolver {
  constructor(private readonly handler: GapFinderFindBacktestRunByIdHandler) {}

  @Query('gapFinderFindBacktestRunById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderBacktestRun> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
