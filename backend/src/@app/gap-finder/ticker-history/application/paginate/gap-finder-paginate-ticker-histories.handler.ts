/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateTickerHistoriesService } from '@app/gap-finder/ticker-history';
import { GapFinderTickerHistoryFieldSchema } from '@app/gap-finder/ticker-history/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateTickerHistoriesHandler {
  constructor(private readonly paginateService: GapFinderPaginateTickerHistoriesService) {}

  @Format(GapFinderTickerHistoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
