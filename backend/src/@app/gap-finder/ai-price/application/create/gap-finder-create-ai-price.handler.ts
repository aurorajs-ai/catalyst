/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice, GapFinderCreateAiPriceInput } from '@api/graphql';
import {
  GapFinderCreateAiPriceService,
  GapFinderFindAiPriceByIdService,
} from '@app/gap-finder/ai-price';
import { GapFinderAiPriceFieldSchema } from '@app/gap-finder/ai-price/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateAiPriceHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateAiPriceService,
    private readonly findByIdService: GapFinderFindAiPriceByIdService,
  ) {}

  @EmitEvent('gapFinder.aiPrice.created')
  @ApplySchema(GapFinderAiPriceFieldSchema)
  async main(
    payload: GapFinderCreateAiPriceInput,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiPrice> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
