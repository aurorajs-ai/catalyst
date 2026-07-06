/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItem } from '@api/graphql';
import { GapFinderFindWatchlistItemByIdHandler } from '@app/gap-finder/watchlist-item';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.watchlistItem.get')
export class GapFinderFindWatchlistItemByIdResolver {
  constructor(private readonly handler: GapFinderFindWatchlistItemByIdHandler) {}

  @Query('gapFinderFindWatchlistItemById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderWatchlistItem> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
