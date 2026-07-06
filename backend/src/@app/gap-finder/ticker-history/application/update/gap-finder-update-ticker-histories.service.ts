/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderUpdateTickerHistoriesInput } from '@api/graphql';
import { GapFinderDrizzleTickerHistoryRepository } from '@app/gap-finder/ticker-history';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateTickerHistoriesService {
  constructor(private readonly repository: GapFinderDrizzleTickerHistoryRepository) {}

  async main(
    payload: GapFinderUpdateTickerHistoriesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
