/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItem } from '@api/graphql';
import {
  GapFinderDeleteWatchlistItemsService,
  GapFinderGetWatchlistItemsService,
} from '@app/gap-finder/watchlist-item';
import { GapFinderWatchlistItemFieldSchema } from '@app/gap-finder/watchlist-item/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteWatchlistItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: GapFinderDeleteWatchlistItemsService,
    private readonly getService: GapFinderGetWatchlistItemsService,
  ) {}

  @EmitEvent('gapFinder.watchlistItem.deleted')
  @Format(GapFinderWatchlistItemFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderWatchlistItem[]> {
    const watchlistItems = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return watchlistItems;
  }
}
