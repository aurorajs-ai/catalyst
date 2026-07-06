/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderCreateWatchlistItemInput, GapFinderWatchlistItem } from '@api/graphql';
import {
  GapFinderCreateWatchlistItemService,
  GapFinderFindWatchlistItemByIdService,
} from '@app/gap-finder/watchlist-item';
import { GapFinderWatchlistItemFieldSchema } from '@app/gap-finder/watchlist-item/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateWatchlistItemHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateWatchlistItemService,
    private readonly findByIdService: GapFinderFindWatchlistItemByIdService,
  ) {}

  @EmitEvent('gapFinder.watchlistItem.created')
  @ApplySchema(GapFinderWatchlistItemFieldSchema)
  async main(
    payload: GapFinderCreateWatchlistItemInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderWatchlistItem> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
