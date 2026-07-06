/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { GapFinderUpdateBacktestResultByIdInput } from '@api/graphql';
import { GapFinderDrizzleBacktestResultRepository } from '@app/gap-finder/backtest-result';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateBacktestResultByIdService {
  constructor(private readonly repository: GapFinderDrizzleBacktestResultRepository) {}

  async main(
    payload: GapFinderUpdateBacktestResultByIdInput,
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
