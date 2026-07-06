/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice } from '@api/graphql';
import { GapFinderDrizzleHistoricalPriceRepository } from '@app/gap-finder/historical-price';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderFindHistoricalPriceByIdService {
  constructor(private readonly repository: GapFinderDrizzleHistoricalPriceRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderHistoricalPrice> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
