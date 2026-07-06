/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import { GapFinderDrizzleBacktestResultRepository } from '@app/gap-finder/backtest-result';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderPaginateBacktestResultsService {
  constructor(private readonly repository: GapFinderDrizzleBacktestResultRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<GapFinderBacktestResult>> {
    return await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
