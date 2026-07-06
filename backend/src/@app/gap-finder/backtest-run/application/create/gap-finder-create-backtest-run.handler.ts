/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun, GapFinderCreateBacktestRunInput } from '@api/graphql';
import {
  GapFinderCreateBacktestRunService,
  GapFinderFindBacktestRunByIdService,
} from '@app/gap-finder/backtest-run';
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateBacktestRunHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateBacktestRunService,
    private readonly findByIdService: GapFinderFindBacktestRunByIdService,
  ) {}

  @EmitEvent('gapFinder.backtestRun.created')
  @ApplySchema(GapFinderBacktestRunFieldSchema)
  async main(
    payload: GapFinderCreateBacktestRunInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestRun> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
