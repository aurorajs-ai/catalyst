/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderTickerHistory } from '@api/graphql';
import { GapFinderGetTickerHistoriesService } from '@app/gap-finder/ticker-history';
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetTickerHistoriesHandler {
  constructor(private readonly getService: GapFinderGetTickerHistoriesService) {}

  @Format(GapFinderTickerHistoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderTickerHistory[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
