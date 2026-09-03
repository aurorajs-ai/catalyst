/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion } from '@api/graphql';
import { BillerFindPromotionService } from '@app/biller/promotion/application/find/biller-find-promotion.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindPromotionHandler {
  constructor(private readonly findService: BillerFindPromotionService) {}

  @Format(BillerPromotionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerPromotion> {
    const promotion = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!promotion) {
      throw new NotFoundException(`BillerPromotion not found`);
    }

    return promotion;
  }
}
