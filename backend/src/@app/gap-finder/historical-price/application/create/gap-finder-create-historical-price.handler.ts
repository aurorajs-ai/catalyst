/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderCreateHistoricalPriceInput, GapFinderHistoricalPrice } from '@api/graphql';
import {
  GapFinderCreateHistoricalPriceService,
  GapFinderFindHistoricalPriceByIdService,
} from '@app/gap-finder/historical-price';
import { GapFinderHistoricalPriceFieldSchema } from '@app/gap-finder/historical-price/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateHistoricalPriceHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateHistoricalPriceService,
    private readonly findByIdService: GapFinderFindHistoricalPriceByIdService,
  ) {}

  @EmitEvent('gapFinder.historicalPrice.created')
  @ApplySchema(GapFinderHistoricalPriceFieldSchema)
  async main(
    payload: GapFinderCreateHistoricalPriceInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderHistoricalPrice> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
