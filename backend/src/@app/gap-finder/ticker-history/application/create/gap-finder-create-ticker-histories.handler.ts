/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderCreateTickerHistoryInput } from '@api/graphql';
import { GapFinderCreateTickerHistoriesService } from '@app/gap-finder/ticker-history';
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateTickerHistoriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateTickerHistoriesService,
  ) {}

  @EmitEvent('gapFinder.tickerHistory.created', { returnInputPayload: true })
  @ApplySchema(GapFinderTickerHistoryFieldSchema)
  async main(
    payload: GapFinderCreateTickerHistoryInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
