/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory, GapFinderUpdateTickerHistoriesInput } from '@api/graphql';
import {
  GapFinderGetTickerHistoriesService,
  GapFinderUpdateTickerHistoriesService,
} from '@app/gap-finder/ticker-history';
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateTickerHistoriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateTickerHistoriesService,
    private readonly getService: GapFinderGetTickerHistoriesService,
  ) {}

  @EmitEvent('gapFinder.tickerHistory.updated')
  @ApplySchema(GapFinderTickerHistoryFieldSchema)
  async main(
    payload: GapFinderUpdateTickerHistoriesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderTickerHistory[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
