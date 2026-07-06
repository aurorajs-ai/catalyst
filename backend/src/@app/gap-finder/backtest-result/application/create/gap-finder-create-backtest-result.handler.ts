/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult, GapFinderCreateBacktestResultInput } from '@api/graphql';
import {
  GapFinderCreateBacktestResultService,
  GapFinderFindBacktestResultByIdService,
} from '@app/gap-finder/backtest-result';
import { GapFinderBacktestResultFieldSchema } from '@app/gap-finder/backtest-result/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateBacktestResultHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateBacktestResultService,
    private readonly findByIdService: GapFinderFindBacktestResultByIdService,
  ) {}

  @EmitEvent('gapFinder.backtestResult.created')
  @ApplySchema(GapFinderBacktestResultFieldSchema)
  async main(
    payload: GapFinderCreateBacktestResultInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestResult> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
