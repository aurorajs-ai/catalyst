/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice, GapFinderUpdateAiPricesInput } from '@api/graphql';
import {
  GapFinderGetAiPricesService,
  GapFinderUpdateAiPricesService,
} from '@app/gap-finder/ai-price';
import { GapFinderAiPriceFieldSchema } from '@app/gap-finder/ai-price/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateAiPricesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: GapFinderUpdateAiPricesService,
    private readonly getService: GapFinderGetAiPricesService,
  ) {}

  @EmitEvent('gapFinder.aiPrice.updated')
  @ApplySchema(GapFinderAiPriceFieldSchema)
  async main(
    payload: GapFinderUpdateAiPricesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiPrice[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
