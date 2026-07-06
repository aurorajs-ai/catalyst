/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderUpdateWatchlistItemsInput } from '@api/graphql';
import { GapFinderDrizzleWatchlistItemRepository } from '@app/gap-finder/watchlist-item';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateWatchlistItemsService {
  constructor(private readonly repository: GapFinderDrizzleWatchlistItemRepository) {}

  async main(
    payload: GapFinderUpdateWatchlistItemsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
