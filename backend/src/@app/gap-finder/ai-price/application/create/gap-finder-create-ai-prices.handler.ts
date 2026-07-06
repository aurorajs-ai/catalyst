/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderCreateAiPriceInput } from '@api/graphql';
import { GapFinderCreateAiPricesService } from '@app/gap-finder/ai-price';
import { GapFinderAiPriceFieldSchema } from '@app/gap-finder/ai-price/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderCreateAiPricesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: GapFinderCreateAiPricesService,
  ) {}

  @EmitEvent('gapFinder.aiPrice.created', { returnInputPayload: true })
  @ApplySchema(GapFinderAiPriceFieldSchema)
  async main(payload: GapFinderCreateAiPriceInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
