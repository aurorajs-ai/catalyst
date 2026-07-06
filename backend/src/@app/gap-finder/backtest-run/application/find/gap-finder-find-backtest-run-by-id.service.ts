/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderBacktestRun } from '@api/graphql';
import { GapFinderDrizzleBacktestRunRepository } from '@app/gap-finder/backtest-run';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindBacktestRunByIdService {
  constructor(private readonly repository: GapFinderDrizzleBacktestRunRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestRun> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
