/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError, BillerCreateBillingRunErrorInput } from '@api/graphql';
import { BillerCreateBillingRunErrorService } from '@app/biller/billing-run-error/application/create/biller-create-billing-run-error.service';
import { BillerFindBillingRunErrorByIdService } from '@app/biller/billing-run-error/application/find/biller-find-billing-run-error-by-id.service';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingRunErrorHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingRunErrorService,
    private readonly findByIdService: BillerFindBillingRunErrorByIdService,
  ) {}

  @EmitEvent('biller.billingRunError.created')
  @ApplySchema({ schema: BillerBillingRunErrorFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingRunErrorInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunError> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
