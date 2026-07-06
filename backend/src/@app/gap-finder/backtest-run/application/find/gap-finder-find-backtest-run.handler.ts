/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun } from '@api/graphql';
import { GapFinderFindBacktestRunService } from '@app/gap-finder/backtest-run';
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindBacktestRunHandler {
  constructor(private readonly findService: GapFinderFindBacktestRunService) {}

  @Format(GapFinderBacktestRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestRun> {
    const backtestRun = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!backtestRun) {
      throw new NotFoundException(`GapFinderBacktestRun not found`);
    }

    return backtestRun;
  }
}
