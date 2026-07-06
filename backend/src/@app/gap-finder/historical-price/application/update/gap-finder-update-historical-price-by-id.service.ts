/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderUpdateHistoricalPriceByIdInput } from '@api/graphql';
import { GapFinderDrizzleHistoricalPriceRepository } from '@app/gap-finder/historical-price';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateHistoricalPriceByIdService {
  constructor(private readonly repository: GapFinderDrizzleHistoricalPriceRepository) {}

  async main(
    payload: GapFinderUpdateHistoricalPriceByIdInput,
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
