/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError } from '@api/graphql';
import { BillerFindBillingRunErrorService } from '@app/biller/billing-run-error/application/find/biller-find-billing-run-error.service';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingRunErrorHandler {
  constructor(private readonly findService: BillerFindBillingRunErrorService) {}

  @Format(BillerBillingRunErrorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunError> {
    const billingRunError = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!billingRunError) {
      throw new NotFoundException(`BillerBillingRunError not found`);
    }

    return billingRunError;
  }
}
