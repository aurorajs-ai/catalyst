/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError } from '@api/graphql';
import { BillerDrizzleBillingRunErrorRepository } from '@app/biller/billing-run-error/infrastructure/drizzle/biller-drizzle-billing-run-error.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindBillingRunErrorService {
  constructor(private readonly repository: BillerDrizzleBillingRunErrorRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunError> {
    const billingRunError = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return billingRunError;
  }
}
