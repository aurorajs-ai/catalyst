/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion } from '@api/graphql';
import { BillerDeletePromotionsService } from '@app/biller/promotion/application/delete/biller-delete-promotions.service';
import { BillerGetPromotionsService } from '@app/biller/promotion/application/get/biller-get-promotions.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeletePromotionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeletePromotionsService,
    private readonly getService: BillerGetPromotionsService,
  ) {}

  @EmitEvent('biller.promotion.deleted')
  @Format(BillerPromotionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerPromotion[]> {
    const promotions = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return promotions;
  }
}
