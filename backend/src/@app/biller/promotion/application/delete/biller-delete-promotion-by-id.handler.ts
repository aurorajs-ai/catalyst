/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion } from '@api/graphql';
import { BillerDeletePromotionByIdService } from '@app/biller/promotion/application/delete/biller-delete-promotion-by-id.service';
import { BillerFindPromotionByIdService } from '@app/biller/promotion/application/find/biller-find-promotion-by-id.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeletePromotionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeletePromotionByIdService,
    private readonly findByIdService: BillerFindPromotionByIdService,
  ) {}

  @EmitEvent('biller.promotion.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return promotion;
  }
}
