/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderCreateBacktestRunInput } from '@api/graphql';
import { GapFinderCreateBacktestRunsService } from '@app/gap-finder/backtest-run';
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateBacktestRunsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateBacktestRunsService,
  ) {}

  @EmitEvent('gapFinder.backtestRun.created', { returnInputPayload: true })
  @ApplySchema(GapFinderBacktestRunFieldSchema)
  async main(
    payload: GapFinderCreateBacktestRunInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
