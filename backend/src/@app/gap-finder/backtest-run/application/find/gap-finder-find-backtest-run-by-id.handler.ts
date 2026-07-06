/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun } from '@api/graphql';
import { GapFinderFindBacktestRunByIdService } from '@app/gap-finder/backtest-run';
import { GapFinderBacktestRunFieldSchema } from '@app/gap-finder/backtest-run/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindBacktestRunByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindBacktestRunByIdService) {}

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

    return backtestRun;
  }
}
