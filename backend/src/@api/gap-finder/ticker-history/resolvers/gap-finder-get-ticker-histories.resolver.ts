/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory } from '@api/graphql';
import { GapFinderGetTickerHistoriesHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.tickerHistory.get')
export class GapFinderGetTickerHistoriesResolver {
  constructor(private readonly handler: GapFinderGetTickerHistoriesHandler) {}

  @Query('gapFinderGetTickerHistories')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderTickerHistory[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
