/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice } from '@api/graphql';
import { GapFinderFindAiPriceService } from '@app/gap-finder/ai-price';
import { GapFinderAiPriceFieldSchema } from '@app/gap-finder/ai-price/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAiPriceHandler {
  constructor(private readonly findService: GapFinderFindAiPriceService) {}

  @Format(GapFinderAiPriceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiPrice> {
    const aiPrice = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!aiPrice) {
      throw new NotFoundException(`GapFinderAiPrice not found`);
    }

    return aiPrice;
  }
}
