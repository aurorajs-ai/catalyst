/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateBacktestResultsService } from '@app/gap-finder/backtest-result';
import { GapFinderBacktestResultFieldSchema } from '@app/gap-finder/backtest-result/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateBacktestResultsHandler {
  constructor(private readonly paginateService: GapFinderPaginateBacktestResultsService) {}

  @Format(GapFinderBacktestResultFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
