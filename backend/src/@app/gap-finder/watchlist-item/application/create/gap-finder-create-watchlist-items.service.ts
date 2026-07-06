/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderCreateWatchlistItemInput } from '@api/graphql';
import { GapFinderDrizzleWatchlistItemRepository } from '@app/gap-finder/watchlist-item';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateWatchlistItemsService {
  constructor(private readonly repository: GapFinderDrizzleWatchlistItemRepository) {}

  async main(
    payload: GapFinderCreateWatchlistItemInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
