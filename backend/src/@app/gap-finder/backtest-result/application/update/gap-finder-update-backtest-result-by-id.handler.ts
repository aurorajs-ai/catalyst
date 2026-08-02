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

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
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
