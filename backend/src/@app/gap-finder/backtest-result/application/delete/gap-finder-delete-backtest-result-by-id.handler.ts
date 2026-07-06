/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import {
  GapFinderDeleteBacktestResultByIdService,
  GapFinderFindBacktestResultByIdService,
} from '@app/gap-finder/backtest-result';
import { GapFinderBacktestResultFieldSchema } from '@app/gap-finder/backtest-result/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteBacktestResultByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteBacktestResultByIdService,
    private readonly findByIdService: GapFinderFindBacktestResultByIdService,
  ) {}

  @EmitEvent('gapFinder.backtestResult.deleted')
  @Format(GapFinderBacktestResultFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestResult> {
    const backtestResult = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!backtestResult) {
      throw new NotFoundException(`GapFinderBacktestResult with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return backtestResult;
  }
}
