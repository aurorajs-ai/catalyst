/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderCreateHistoricalPriceInput } from '@api/graphql';
import { GapFinderCreateHistoricalPricesService } from '@app/gap-finder/historical-price';
import { GapFinderHistoricalPriceFieldSchema } from '@app/gap-finder/historical-price/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateHistoricalPricesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateHistoricalPricesService,
  ) {}

  @EmitEvent('gapFinder.historicalPrice.created', { returnInputPayload: true })
  @ApplySchema(GapFinderHistoricalPriceFieldSchema)
  async main(
    payload: GapFinderCreateHistoricalPriceInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
