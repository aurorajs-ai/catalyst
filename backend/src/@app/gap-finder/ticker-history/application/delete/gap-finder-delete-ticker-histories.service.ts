/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderDrizzleTickerHistoryRepository } from '@app/gap-finder/ticker-history';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteTickerHistoriesService {
  constructor(private readonly repository: GapFinderDrizzleTickerHistoryRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const tickerHistories = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (tickerHistories.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
