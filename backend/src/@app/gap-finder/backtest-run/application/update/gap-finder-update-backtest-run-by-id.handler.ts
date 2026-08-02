/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun, GapFinderUpdateBacktestRunByIdInput } from '@api/graphql';
import {
  GapFinderFindBacktestRunByIdService,
  GapFinderUpdateBacktestRunByIdService,
} from '@app/gap-finder/backtest-run';
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateBacktestRunByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateBacktestRunByIdService,
    private readonly findByIdService: GapFinderFindBacktestRunByIdService,
  ) {}

  @EmitEvent('gapFinder.backtestRun.updated')
  @ApplySchema(GapFinderBacktestRunFieldSchema)
  async main(
    payload: GapFinderUpdateBacktestRunByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestRun> {
    const backtestRun = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!backtestRun) {
      throw new NotFoundException(`GapFinderBacktestRun with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, backtestRun);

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
