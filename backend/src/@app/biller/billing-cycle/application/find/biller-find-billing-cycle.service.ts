/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerDrizzleBillingCycleRepository } from '@app/biller/billing-cycle/infrastructure/drizzle/biller-drizzle-billing-cycle.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindBillingCycleService {
  constructor(private readonly repository: BillerDrizzleBillingCycleRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingCycle> {
    const billingCycle = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return billingCycle;
  }
}
