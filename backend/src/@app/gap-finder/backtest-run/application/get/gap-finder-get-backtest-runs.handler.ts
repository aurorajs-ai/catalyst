/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun } from '@api/graphql';
import { GapFinderGetBacktestRunsService } from '@app/gap-finder/backtest-run';
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetBacktestRunsHandler {
  constructor(private readonly getService: GapFinderGetBacktestRunsService) {}

  @Format(GapFinderBacktestRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestRun[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
