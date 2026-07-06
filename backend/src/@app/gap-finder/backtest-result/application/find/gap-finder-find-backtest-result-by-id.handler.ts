/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import { GapFinderFindBacktestResultByIdService } from '@app/gap-finder/backtest-result';
import { GapFinderBacktestResultFieldSchema } from '@app/gap-finder/backtest-result/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindBacktestResultByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindBacktestResultByIdService) {}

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

    return backtestResult;
  }
}
