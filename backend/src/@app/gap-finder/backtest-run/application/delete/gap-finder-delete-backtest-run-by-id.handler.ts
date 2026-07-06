/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun } from '@api/graphql';
import {
  GapFinderDeleteBacktestRunByIdService,
  GapFinderFindBacktestRunByIdService,
} from '@app/gap-finder/backtest-run';
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteBacktestRunByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteBacktestRunByIdService,
    private readonly findByIdService: GapFinderFindBacktestRunByIdService,
  ) {}

  @EmitEvent('gapFinder.backtestRun.deleted')
  @Format(GapFinderBacktestRunFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestRun> {
    const backtestRun = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!backtestRun) {
      throw new NotFoundException(`GapFinderBacktestRun with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return backtestRun;
  }
}
