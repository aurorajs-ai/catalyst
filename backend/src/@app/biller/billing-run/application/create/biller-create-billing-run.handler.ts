/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun, BillerCreateBillingRunInput } from '@api/graphql';
import { BillerCreateBillingRunService } from '@app/biller/billing-run/application/create/biller-create-billing-run.service';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run/application/find/biller-find-billing-run-by-id.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingRunHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingRunService,
    private readonly findByIdService: BillerFindBillingRunByIdService,
  ) {}

  @EmitEvent('biller.billingRun.created')
  @ApplySchema({ schema: BillerBillingRunFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingRunInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRun> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
