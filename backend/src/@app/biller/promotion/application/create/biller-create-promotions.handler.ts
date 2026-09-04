/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerCreatePromotionInput } from '@api/graphql';
import { BillerCreatePromotionsService } from '@app/biller/promotion/application/create/biller-create-promotions.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreatePromotionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreatePromotionsService,
  ) {}

  @EmitEvent('biller.promotion.created', { returnInputPayload: true })
  @ApplySchema(BillerPromotionFieldSchema)
  async main(payload: BillerCreatePromotionInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
