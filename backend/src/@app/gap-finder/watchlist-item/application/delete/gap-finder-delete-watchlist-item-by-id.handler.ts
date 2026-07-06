/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItem } from '@api/graphql';
import {
  GapFinderDeleteWatchlistItemByIdService,
  GapFinderFindWatchlistItemByIdService,
} from '@app/gap-finder/watchlist-item';
import { GapFinderWatchlistItemFieldSchema } from '@app/gap-finder/watchlist-item/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteWatchlistItemByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteWatchlistItemByIdService,
    private readonly findByIdService: GapFinderFindWatchlistItemByIdService,
  ) {}

  @EmitEvent('gapFinder.watchlistItem.deleted')
  @Format(GapFinderWatchlistItemFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderWatchlistItem> {
    const watchlistItem = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!watchlistItem) {
      throw new NotFoundException(`GapFinderWatchlistItem with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return watchlistItem;
  }
}
