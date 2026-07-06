/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderDrizzleHistoricalPriceRepository } from '@app/gap-finder/historical-price';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderDeleteHistoricalPricesService {
  constructor(private readonly repository: GapFinderDrizzleHistoricalPriceRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const historicalPrices = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (historicalPrices.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
