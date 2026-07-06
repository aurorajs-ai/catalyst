/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory } from '@api/graphql';
import {
  GapFinderDeleteTickerHistoryByIdService,
  GapFinderFindTickerHistoryByIdService,
} from '@app/gap-finder/ticker-history';
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteTickerHistoryByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteTickerHistoryByIdService,
    private readonly findByIdService: GapFinderFindTickerHistoryByIdService,
  ) {}

  @EmitEvent('gapFinder.tickerHistory.deleted')
  @Format(GapFinderTickerHistoryFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderTickerHistory> {
    const tickerHistory = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!tickerHistory) {
      throw new NotFoundException(`GapFinderTickerHistory with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return tickerHistory;
  }
}
