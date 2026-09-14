/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerCreateBillingCycleInput } from '@api/graphql';
import { BillerDrizzleBillingCycleRepository } from '@app/biller/billing-cycle/infrastructure/drizzle/biller-drizzle-billing-cycle.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerCreateBillingCycleService {
  constructor(private readonly repository: BillerDrizzleBillingCycleRepository) {}

  async main(payload: BillerCreateBillingCycleInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
