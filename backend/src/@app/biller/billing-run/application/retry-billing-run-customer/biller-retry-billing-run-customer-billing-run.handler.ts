/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerUpdateBillingRunByIdDto } from '@api/biller/billing-run';
import { BillerUpdateBillingRunByIdInput } from '@api/graphql';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerRetryBillingRunCustomerBillingRunHandler {
  // TODO: inject services needed for this operation
  constructor() {}

  async main(
    payload: BillerUpdateBillingRunByIdInput | BillerUpdateBillingRunByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // TODO: implement business logic
    return true;
  }
}
