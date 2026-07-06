/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory } from '@api/graphql';
import { GapFinderFindTickerHistoryByIdHandler } from '@app/gap-finder/ticker-history';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.tickerHistory.get')
export class GapFinderFindTickerHistoryByIdResolver {
  constructor(private readonly handler: GapFinderFindTickerHistoryByIdHandler) {}

  @Query('gapFinderFindTickerHistoryById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderTickerHistory> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
