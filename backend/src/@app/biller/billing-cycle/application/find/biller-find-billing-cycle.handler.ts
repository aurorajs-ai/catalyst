/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerFindBillingCycleService } from '@app/biller/billing-cycle/application/find/biller-find-billing-cycle.service';
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingCycleHandler {
  constructor(private readonly findService: BillerFindBillingCycleService) {}

  @Format(BillerBillingCycleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingCycle> {
    const billingCycle = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!billingCycle) {
      throw new NotFoundException(`BillerBillingCycle not found`);
    }

    return billingCycle;
  }
}
