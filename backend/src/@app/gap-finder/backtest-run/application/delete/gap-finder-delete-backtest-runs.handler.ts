/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun } from '@api/graphql';
import {
  GapFinderDeleteBacktestRunsService,
  GapFinderGetBacktestRunsService,
} from '@app/gap-finder/backtest-run';
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteBacktestRunsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: GapFinderDeleteBacktestRunsService,
    private readonly getService: GapFinderGetBacktestRunsService,
  ) {}

  @EmitEvent('gapFinder.backtestRun.deleted')
  @Format(GapFinderBacktestRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestRun[]> {
    const backtestRuns = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return backtestRuns;
  }
}
