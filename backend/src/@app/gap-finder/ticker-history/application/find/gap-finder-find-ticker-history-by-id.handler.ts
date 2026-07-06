/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory } from '@api/graphql';
import { GapFinderFindTickerHistoryByIdService } from '@app/gap-finder/ticker-history';
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindTickerHistoryByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindTickerHistoryByIdService) {}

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

    return tickerHistory;
  }
}
