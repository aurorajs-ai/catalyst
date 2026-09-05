/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerCreateBillingPeriodInput } from '@api/graphql';
import { BillerDrizzleBillingPeriodRepository } from '@app/biller/billing-period/infrastructure/drizzle/biller-drizzle-billing-period.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerCreateBillingPeriodsService {
  constructor(private readonly repository: BillerDrizzleBillingPeriodRepository) {}

  async main(payload: BillerCreateBillingPeriodInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
