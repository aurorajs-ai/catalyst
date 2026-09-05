/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod } from '@api/graphql';
import { BillerDrizzleBillingPeriodRepository } from '@app/biller/billing-period/infrastructure/drizzle/biller-drizzle-billing-period.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindBillingPeriodService {
  constructor(private readonly repository: BillerDrizzleBillingPeriodRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingPeriod> {
    const billingPeriod = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return billingPeriod;
  }
}
