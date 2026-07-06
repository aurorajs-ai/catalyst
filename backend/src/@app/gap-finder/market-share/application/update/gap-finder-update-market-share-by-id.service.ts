/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { GapFinderUpdateMarketShareByIdInput } from '@api/graphql';
import { GapFinderDrizzleMarketShareRepository } from '@app/gap-finder/market-share';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateMarketShareByIdService {
  constructor(private readonly repository: GapFinderDrizzleMarketShareRepository) {}

  async main(
    payload: GapFinderUpdateMarketShareByIdInput,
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
