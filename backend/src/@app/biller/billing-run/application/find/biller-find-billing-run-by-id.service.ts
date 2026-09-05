/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun } from '@api/graphql';
import { BillerDrizzleBillingRunRepository } from '@app/biller/billing-run/infrastructure/drizzle/biller-drizzle-billing-run.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindBillingRunByIdService {
  constructor(private readonly repository: BillerDrizzleBillingRunRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRun> {
    const billingRun = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return billingRun;
  }
}
