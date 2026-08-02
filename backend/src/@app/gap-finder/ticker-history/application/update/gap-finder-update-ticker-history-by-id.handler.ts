/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory, GapFinderUpdateTickerHistoryByIdInput } from '@api/graphql';
import {
  GapFinderFindTickerHistoryByIdService,
  GapFinderUpdateTickerHistoryByIdService,
} from '@app/gap-finder/ticker-history';
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateTickerHistoryByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateTickerHistoryByIdService,
    private readonly findByIdService: GapFinderFindTickerHistoryByIdService,
  ) {}

  @EmitEvent('gapFinder.tickerHistory.updated')
  @ApplySchema(GapFinderTickerHistoryFieldSchema)
  async main(
    payload: GapFinderUpdateTickerHistoryByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderTickerHistory> {
    const tickerHistory = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!tickerHistory) {
      throw new NotFoundException(`GapFinderTickerHistory with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, tickerHistory);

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
