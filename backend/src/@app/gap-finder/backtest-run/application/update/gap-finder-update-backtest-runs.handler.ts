/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun, GapFinderUpdateBacktestRunsInput } from '@api/graphql';
import {
  GapFinderGetBacktestRunsService,
  GapFinderUpdateBacktestRunsService,
} from '@app/gap-finder/backtest-run';
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateBacktestRunsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateBacktestRunsService,
    private readonly getService: GapFinderGetBacktestRunsService,
  ) {}

  @EmitEvent('gapFinder.backtestRun.updated')
  @ApplySchema(GapFinderBacktestRunFieldSchema)
  async main(
    payload: GapFinderUpdateBacktestRunsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestRun[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
