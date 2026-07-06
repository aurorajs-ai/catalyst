/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderBacktestResult } from '@api/graphql';
import { GapFinderDrizzleBacktestResultRepository } from '@app/gap-finder/backtest-result';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindBacktestResultByIdService {
  constructor(private readonly repository: GapFinderDrizzleBacktestResultRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderBacktestResult> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
