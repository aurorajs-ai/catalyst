/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { GapFinderUpdateWatchlistItemByIdInput, GapFinderWatchlistItem } from '@api/graphql';
import {
  GapFinderFindWatchlistItemByIdService,
  GapFinderUpdateWatchlistItemByIdService,
} from '@app/gap-finder/watchlist-item';
import { GapFinderWatchlistItemFieldSchema } from '@app/gap-finder/watchlist-item/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateWatchlistItemByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateWatchlistItemByIdService,
    private readonly findByIdService: GapFinderFindWatchlistItemByIdService,
  ) {}

  @EmitEvent('gapFinder.watchlistItem.updated')
  @ApplySchema(GapFinderWatchlistItemFieldSchema)
  async main(
    payload: GapFinderUpdateWatchlistItemByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderWatchlistItem> {
    const watchlistItem = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!watchlistItem) {
      throw new NotFoundException(`GapFinderWatchlistItem with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, watchlistItem);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
