/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage, BillerCreateBillingRunStageInput } from '@api/graphql';
import { BillerCreateBillingRunStageService } from '@app/biller/billing-run-stage/application/create/biller-create-billing-run-stage.service';
import { BillerFindBillingRunStageByIdService } from '@app/biller/billing-run-stage/application/find/biller-find-billing-run-stage-by-id.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingRunStageHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingRunStageService,
    private readonly findByIdService: BillerFindBillingRunStageByIdService,
  ) {}

  @EmitEvent('biller.billingRunStage.created')
  @ApplySchema({ schema: BillerBillingRunStageFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingRunStageInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStage> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
