/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderCreateWatchlistItemInput } from '@api/graphql';
import { GapFinderCreateWatchlistItemsService } from '@app/gap-finder/watchlist-item';
import { GapFinderWatchlistItemFieldSchema } from '@app/gap-finder/watchlist-item/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateWatchlistItemsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateWatchlistItemsService,
  ) {}

  @EmitEvent('gapFinder.watchlistItem.created', { returnInputPayload: true })
  @ApplySchema(GapFinderWatchlistItemFieldSchema)
  async main(
    payload: GapFinderCreateWatchlistItemInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
