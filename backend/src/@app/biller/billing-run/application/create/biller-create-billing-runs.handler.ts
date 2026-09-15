/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerCreateBillingRunInput } from '@api/graphql';
import { BillerCreateBillingRunsService } from '@app/biller/billing-run/application/create/biller-create-billing-runs.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingRunsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingRunsService,
  ) {}

  @EmitEvent('biller.billingRun.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerBillingRunFieldSchema, operation: 'create' })
  async main(payload: BillerCreateBillingRunInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
