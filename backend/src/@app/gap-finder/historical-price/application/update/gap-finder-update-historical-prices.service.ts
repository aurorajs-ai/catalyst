/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderUpdateHistoricalPricesInput } from '@api/graphql';
import { GapFinderDrizzleHistoricalPriceRepository } from '@app/gap-finder/historical-price';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderUpdateHistoricalPricesService {
  constructor(private readonly repository: GapFinderDrizzleHistoricalPriceRepository) {}

  async main(
    payload: GapFinderUpdateHistoricalPricesInput,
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
