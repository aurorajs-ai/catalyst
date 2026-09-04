/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion } from '@api/graphql';
import { BillerFindPromotionByIdService } from '@app/biller/promotion/application/find/biller-find-promotion-by-id.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindPromotionByIdHandler {
  constructor(private readonly findByIdService: BillerFindPromotionByIdService) {}

  @Format(BillerPromotionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerPromotion> {
    const promotion = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!promotion) {
      throw new NotFoundException(`BillerPromotion with id: ${id}, not found`);
    }

    return promotion;
  }
}
