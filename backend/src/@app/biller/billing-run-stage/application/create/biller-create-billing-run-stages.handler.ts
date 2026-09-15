/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerCreateBillingRunStageInput } from '@api/graphql';
import { BillerCreateBillingRunStagesService } from '@app/biller/billing-run-stage/application/create/biller-create-billing-run-stages.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingRunStagesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingRunStagesService,
  ) {}

  @EmitEvent('biller.billingRunStage.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerBillingRunStageFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingRunStageInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
