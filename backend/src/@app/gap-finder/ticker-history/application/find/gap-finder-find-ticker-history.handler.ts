/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory } from '@api/graphql';
import { GapFinderFindTickerHistoryService } from '@app/gap-finder/ticker-history';
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindTickerHistoryHandler {
  constructor(private readonly findService: GapFinderFindTickerHistoryService) {}

  @Format(GapFinderTickerHistoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderTickerHistory> {
    const tickerHistory = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!tickerHistory) {
      throw new NotFoundException(`GapFinderTickerHistory not found`);
    }

    return tickerHistory;
  }
}
