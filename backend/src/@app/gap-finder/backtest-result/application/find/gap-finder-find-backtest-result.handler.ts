/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import { GapFinderFindBacktestResultService } from '@app/gap-finder/backtest-result';
import { GapFinderBacktestResultFieldSchema } from '@app/gap-finder/backtest-result/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindBacktestResultHandler {
  constructor(private readonly findService: GapFinderFindBacktestResultService) {}

  @Format(GapFinderBacktestResultFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestResult> {
    const backtestResult = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!backtestResult) {
      throw new NotFoundException(`GapFinderBacktestResult not found`);
    }

    return backtestResult;
  }
}
