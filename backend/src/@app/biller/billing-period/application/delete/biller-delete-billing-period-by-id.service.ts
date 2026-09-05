/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerDrizzleBillingPeriodRepository } from '@app/biller/billing-period/infrastructure/drizzle/biller-drizzle-billing-period.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteBillingPeriodByIdService {
  constructor(private readonly repository: BillerDrizzleBillingPeriodRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const billingPeriod = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(billingPeriod.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
