/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderUpdateWatchlistItemsInput, GapFinderWatchlistItem } from '@api/graphql';
import {
  GapFinderGetWatchlistItemsService,
  GapFinderUpdateWatchlistItemsService,
} from '@app/gap-finder/watchlist-item';
import { GapFinderWatchlistItemFieldSchema } from '@app/gap-finder/watchlist-item/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateWatchlistItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateWatchlistItemsService,
    private readonly getService: GapFinderGetWatchlistItemsService,
  ) {}

  @EmitEvent('gapFinder.watchlistItem.updated')
  @ApplySchema(GapFinderWatchlistItemFieldSchema)
  async main(
    payload: GapFinderUpdateWatchlistItemsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderWatchlistItem[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
