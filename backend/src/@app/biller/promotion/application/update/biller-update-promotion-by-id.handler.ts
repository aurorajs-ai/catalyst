/**
 * @aurora-catalyst-generated
 * @source cliter/biller/promotion.aurora.yaml
 */
import { BillerPromotion, BillerUpdatePromotionByIdInput } from '@api/graphql';
import { BillerFindPromotionByIdService } from '@app/biller/promotion/application/find/biller-find-promotion-by-id.service';
import { BillerUpdatePromotionByIdService } from '@app/biller/promotion/application/update/biller-update-promotion-by-id.service';
import { BillerPromotionFieldSchema } from '@app/biller/promotion/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdatePromotionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdatePromotionByIdService,
    private readonly findByIdService: BillerFindPromotionByIdService,
  ) {}

  @EmitEvent('biller.promotion.updated')
  @ApplySchema(BillerPromotionFieldSchema)
  async main(
    payload: BillerUpdatePromotionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerPromotion> {
    const promotion = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!promotion) {
      throw new NotFoundException(`BillerPromotion with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, promotion);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
