/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderUpdateBacktestRunByIdInput } from '@api/graphql';
import { GapFinderDrizzleBacktestRunRepository } from '@app/gap-finder/backtest-run';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateBacktestRunByIdService {
  constructor(private readonly repository: GapFinderDrizzleBacktestRunRepository) {}

  async main(
    payload: GapFinderUpdateBacktestRunByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
