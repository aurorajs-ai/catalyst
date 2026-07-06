/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import { GapFinderGetBacktestResultsService } from '@app/gap-finder/backtest-result';
import { GapFinderBacktestResultFieldSchema } from '@app/gap-finder/backtest-result/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetBacktestResultsHandler {
  constructor(private readonly getService: GapFinderGetBacktestResultsService) {}

  @Format(GapFinderBacktestResultFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestResult[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
