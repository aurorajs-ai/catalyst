/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { GapFinderCreateBacktestRunInput } from '@api/graphql';
import { GapFinderDrizzleBacktestRunRepository } from '@app/gap-finder/backtest-run';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateBacktestRunsService {
  constructor(private readonly repository: GapFinderDrizzleBacktestRunRepository) {}

  async main(payload: GapFinderCreateBacktestRunInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
