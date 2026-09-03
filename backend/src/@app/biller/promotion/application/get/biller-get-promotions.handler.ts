/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion } from '@api/graphql';
import { BillerGetPromotionsService } from '@app/biller/promotion/application/get/biller-get-promotions.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetPromotionsHandler {
  constructor(private readonly getService: BillerGetPromotionsService) {}

  @Format(BillerPromotionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerPromotion[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
