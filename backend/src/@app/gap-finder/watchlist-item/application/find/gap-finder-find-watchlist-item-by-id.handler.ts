/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItem } from '@api/graphql';
import { GapFinderFindWatchlistItemByIdService } from '@app/gap-finder/watchlist-item';
import { GapFinderWatchlistItemFieldSchema } from '@app/gap-finder/watchlist-item/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindWatchlistItemByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindWatchlistItemByIdService) {}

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

    return watchlistItem;
  }
}
