/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice } from '@api/graphql';
import { GapFinderFindHistoricalPriceByIdService } from '@app/gap-finder/historical-price';
import { GapFinderHistoricalPriceFieldSchema } from '@app/gap-finder/historical-price/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindHistoricalPriceByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindHistoricalPriceByIdService) {}

  @Format(GapFinderHistoricalPriceFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderHistoricalPrice> {
    const historicalPrice = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!historicalPrice) {
      throw new NotFoundException(`GapFinderHistoricalPrice with id: ${id}, not found`);
    }

    return historicalPrice;
  }
}
