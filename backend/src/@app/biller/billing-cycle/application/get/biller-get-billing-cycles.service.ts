/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerDrizzleBillingCycleRepository } from '@app/biller/billing-cycle/infrastructure/drizzle/biller-drizzle-billing-cycle.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetBillingCyclesService {
  constructor(private readonly repository: BillerDrizzleBillingCycleRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingCycle[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
