/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerCreateBillingRunErrorInput } from '@api/graphql';
import { BillerCreateBillingRunErrorsService } from '@app/biller/billing-run-error/application/create/biller-create-billing-run-errors.service';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingRunErrorsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingRunErrorsService,
  ) {}

  @EmitEvent('biller.billingRunError.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerBillingRunErrorFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingRunErrorInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
