/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice } from '@api/graphql';
import { GapFinderFindHistoricalPriceService } from '@app/gap-finder/historical-price';
import { GapFinderHistoricalPriceFieldSchema } from '@app/gap-finder/historical-price/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindHistoricalPriceHandler {
  constructor(private readonly findService: GapFinderFindHistoricalPriceService) {}

  @Format(GapFinderHistoricalPriceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderHistoricalPrice> {
    const historicalPrice = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!historicalPrice) {
      throw new NotFoundException(`GapFinderHistoricalPrice not found`);
    }

    return historicalPrice;
  }
}
