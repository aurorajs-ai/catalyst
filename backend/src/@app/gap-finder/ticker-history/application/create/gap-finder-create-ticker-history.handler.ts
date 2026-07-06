/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderCreateTickerHistoryInput, GapFinderTickerHistory } from '@api/graphql';
import {
  GapFinderCreateTickerHistoryService,
  GapFinderFindTickerHistoryByIdService,
} from '@app/gap-finder/ticker-history';
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateTickerHistoryHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateTickerHistoryService,
    private readonly findByIdService: GapFinderFindTickerHistoryByIdService,
  ) {}

  @EmitEvent('gapFinder.tickerHistory.created')
  @ApplySchema(GapFinderTickerHistoryFieldSchema)
  async main(
    payload: GapFinderCreateTickerHistoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderTickerHistory> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
