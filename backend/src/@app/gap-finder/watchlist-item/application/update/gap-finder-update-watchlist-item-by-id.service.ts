/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderUpdateWatchlistItemByIdInput } from '@api/graphql';
import { GapFinderDrizzleWatchlistItemRepository } from '@app/gap-finder/watchlist-item';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateWatchlistItemByIdService {
  constructor(private readonly repository: GapFinderDrizzleWatchlistItemRepository) {}

  async main(
    payload: GapFinderUpdateWatchlistItemByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
