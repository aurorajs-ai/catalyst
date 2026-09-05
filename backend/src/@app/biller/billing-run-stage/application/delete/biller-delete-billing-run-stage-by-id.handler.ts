/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage } from '@api/graphql';
import { BillerDeleteBillingRunStageByIdService } from '@app/biller/billing-run-stage/application/delete/biller-delete-billing-run-stage-by-id.service';
import { BillerFindBillingRunStageByIdService } from '@app/biller/billing-run-stage/application/find/biller-find-billing-run-stage-by-id.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingRunStageByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteBillingRunStageByIdService,
    private readonly findByIdService: BillerFindBillingRunStageByIdService,
  ) {}

  @EmitEvent('biller.billingRunStage.deleted')
  @Format(BillerBillingRunStageFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStage> {
    const billingRunStage = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!billingRunStage) {
      throw new NotFoundException(`BillerBillingRunStage with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return billingRunStage;
  }
}
