/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError, BillerUpdateBillingRunErrorsInput } from '@api/graphql';
import { BillerGetBillingRunErrorsService } from '@app/biller/billing-run-error/application/get/biller-get-billing-run-errors.service';
import { BillerUpdateBillingRunErrorsService } from '@app/biller/billing-run-error/application/update/biller-update-billing-run-errors.service';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateBillingRunErrorsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateBillingRunErrorsService,
    private readonly getService: BillerGetBillingRunErrorsService,
  ) {}

  @EmitEvent('biller.billingRunError.updated')
  @ApplySchema({ schema: BillerBillingRunErrorFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateBillingRunErrorsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunError[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
