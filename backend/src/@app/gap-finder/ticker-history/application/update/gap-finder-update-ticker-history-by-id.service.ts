/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { GapFinderUpdateTickerHistoryByIdInput } from '@api/graphql';
import { GapFinderDrizzleTickerHistoryRepository } from '@app/gap-finder/ticker-history';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateTickerHistoryByIdService {
  constructor(private readonly repository: GapFinderDrizzleTickerHistoryRepository) {}

  async main(
    payload: GapFinderUpdateTickerHistoryByIdInput,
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
