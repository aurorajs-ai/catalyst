/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice } from '@api/graphql';
import { GapFinderFindAiPriceByIdService } from '@app/gap-finder/ai-price';
import { GapFinderAiPriceFieldSchema } from '@app/gap-finder/ai-price/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAiPriceByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindAiPriceByIdService) {}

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

    return aiPrice;
  }
}
