/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult, GapFinderUpdateBacktestResultByIdInput } from '@api/graphql';
import {
  GapFinderFindBacktestResultByIdService,
  GapFinderUpdateBacktestResultByIdService,
} from '@app/gap-finder/backtest-result';
import { GapFinderBacktestResultFieldSchema } from '@app/gap-finder/backtest-result/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateBacktestResultByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateBacktestResultByIdService,
    private readonly findByIdService: GapFinderFindBacktestResultByIdService,
  ) {}

  @EmitEvent('gapFinder.backtestResult.updated')
  @ApplySchema(GapFinderBacktestResultFieldSchema)
  async main(
    payload: GapFinderUpdateBacktestResultByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestResult> {
    const backtestResult = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!backtestResult) {
      throw new NotFoundException(`GapFinderBacktestResult with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, backtestResult);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
