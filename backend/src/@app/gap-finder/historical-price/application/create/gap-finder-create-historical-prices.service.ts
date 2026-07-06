/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderCreateHistoricalPriceInput } from '@api/graphql';
import { GapFinderDrizzleHistoricalPriceRepository } from '@app/gap-finder/historical-price';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderCreateHistoricalPricesService {
  constructor(private readonly repository: GapFinderDrizzleHistoricalPriceRepository) {}

  async main(
    payload: GapFinderCreateHistoricalPriceInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
