/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItem } from '@api/graphql';
import { GapFinderGetWatchlistItemsHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.watchlistItem.get')
export class GapFinderGetWatchlistItemsResolver {
  constructor(private readonly handler: GapFinderGetWatchlistItemsHandler) {}

  @Query('gapFinderGetWatchlistItems')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderWatchlistItem[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
