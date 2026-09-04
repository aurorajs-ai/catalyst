/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion, BillerUpdatePromotionsInput } from '@api/graphql';
import { BillerGetPromotionsService } from '@app/biller/promotion/application/get/biller-get-promotions.service';
import { BillerUpdatePromotionsService } from '@app/biller/promotion/application/update/biller-update-promotions.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdatePromotionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdatePromotionsService,
    private readonly getService: BillerGetPromotionsService,
  ) {}

  @EmitEvent('biller.promotion.updated')
  @ApplySchema(BillerPromotionFieldSchema)
  async main(
    payload: BillerUpdatePromotionsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerPromotion[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
