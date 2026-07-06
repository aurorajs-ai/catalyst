/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItem } from '@api/graphql';
import { GapFinderFindWatchlistItemService } from '@app/gap-finder/watchlist-item';
import { GapFinderWatchlistItemFieldSchema } from '@app/gap-finder/watchlist-item/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindWatchlistItemHandler {
  constructor(private readonly findService: GapFinderFindWatchlistItemService) {}

  @Format(GapFinderWatchlistItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderWatchlistItem> {
    const watchlistItem = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!watchlistItem) {
      throw new NotFoundException(`GapFinderWatchlistItem not found`);
    }

    return watchlistItem;
  }
}
