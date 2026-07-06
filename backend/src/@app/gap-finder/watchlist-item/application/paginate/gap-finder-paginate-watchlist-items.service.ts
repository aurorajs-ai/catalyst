/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderWatchlistItem } from '@api/graphql';
import { GapFinderDrizzleWatchlistItemRepository } from '@app/gap-finder/watchlist-item';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateWatchlistItemsService {
  constructor(private readonly repository: GapFinderDrizzleWatchlistItemRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<GapFinderWatchlistItem>> {
    return await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
