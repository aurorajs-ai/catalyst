/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItem } from '@api/graphql';
import { GapFinderGetWatchlistItemsService } from '@app/gap-finder/watchlist-item';
import { GapFinderWatchlistItemFieldSchema } from '@app/gap-finder/watchlist-item/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetWatchlistItemsHandler {
  constructor(private readonly getService: GapFinderGetWatchlistItemsService) {}

  @Format(GapFinderWatchlistItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderWatchlistItem[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
