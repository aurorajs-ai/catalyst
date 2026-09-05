/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError } from '@api/graphql';
import { BillerDeleteBillingRunErrorsService } from '@app/biller/billing-run-error/application/delete/biller-delete-billing-run-errors.service';
import { BillerGetBillingRunErrorsService } from '@app/biller/billing-run-error/application/get/biller-get-billing-run-errors.service';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingRunErrorsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteBillingRunErrorsService,
    private readonly getService: BillerGetBillingRunErrorsService,
  ) {}

  @EmitEvent('biller.billingRunError.deleted')
  @Format(BillerBillingRunErrorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunError[]> {
    const billingRunErrors = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return billingRunErrors;
  }
}
