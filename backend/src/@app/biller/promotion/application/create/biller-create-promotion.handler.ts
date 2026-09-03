/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerCreatePromotionInput, BillerPromotion } from '@api/graphql';
import { BillerCreatePromotionService } from '@app/biller/promotion/application/create/biller-create-promotion.service';
import { BillerFindPromotionByIdService } from '@app/biller/promotion/application/find/biller-find-promotion-by-id.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreatePromotionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreatePromotionService,
    private readonly findByIdService: BillerFindPromotionByIdService,
  ) {}

  @EmitEvent('biller.promotion.created')
  @ApplySchema(BillerPromotionFieldSchema)
  async main(
    payload: BillerCreatePromotionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerPromotion> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
