/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice } from '@api/graphql';
import {
  GapFinderDeleteHistoricalPriceByIdService,
  GapFinderFindHistoricalPriceByIdService,
} from '@app/gap-finder/historical-price';
import { GapFinderHistoricalPriceFieldSchema } from '@app/gap-finder/historical-price/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteHistoricalPriceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteHistoricalPriceByIdService,
    private readonly findByIdService: GapFinderFindHistoricalPriceByIdService,
  ) {}

  @EmitEvent('gapFinder.historicalPrice.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return historicalPrice;
  }
}
