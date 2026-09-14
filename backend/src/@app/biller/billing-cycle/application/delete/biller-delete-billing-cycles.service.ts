/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerDrizzleBillingCycleRepository } from '@app/biller/billing-cycle/infrastructure/drizzle/biller-drizzle-billing-cycle.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteBillingCyclesService {
  constructor(private readonly repository: BillerDrizzleBillingCycleRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const billingCycles = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (billingCycles.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
