/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice } from '@api/graphql';
import {
  GapFinderDeleteAiPriceByIdService,
  GapFinderFindAiPriceByIdService,
} from '@app/gap-finder/ai-price';
import { GapFinderAiPriceFieldSchema } from '@app/gap-finder/ai-price/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteAiPriceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteAiPriceByIdService,
    private readonly findByIdService: GapFinderFindAiPriceByIdService,
  ) {}

  @EmitEvent('gapFinder.aiPrice.deleted')
  @Format(GapFinderAiPriceFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiPrice> {
    const aiPrice = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!aiPrice) {
      throw new NotFoundException(`GapFinderAiPrice with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return aiPrice;
  }
}
