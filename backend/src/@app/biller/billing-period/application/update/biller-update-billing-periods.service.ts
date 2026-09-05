/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerUpdateBillingPeriodsInput } from '@api/graphql';
import { BillerDrizzleBillingPeriodRepository } from '@app/biller/billing-period/infrastructure/drizzle/biller-drizzle-billing-period.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateBillingPeriodsService {
  constructor(private readonly repository: BillerDrizzleBillingPeriodRepository) {}

  async main(
    payload: BillerUpdateBillingPeriodsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
