/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/historical-price.aurora.yaml
 */
import { GapFinderHistoricalPrice, GapFinderUpdateHistoricalPricesInput } from '@api/graphql';
import {
  GapFinderGetHistoricalPricesService,
  GapFinderUpdateHistoricalPricesService,
} from '@app/gap-finder/historical-price';
import { GapFinderHistoricalPriceFieldSchema } from '@app/gap-finder/historical-price/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateHistoricalPricesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateHistoricalPricesService,
    private readonly getService: GapFinderGetHistoricalPricesService,
  ) {}

  @EmitEvent('gapFinder.historicalPrice.updated')
  @ApplySchema(GapFinderHistoricalPriceFieldSchema)
  async main(
    payload: GapFinderUpdateHistoricalPricesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderHistoricalPrice[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
