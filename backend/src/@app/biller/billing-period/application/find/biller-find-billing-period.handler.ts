/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod } from '@api/graphql';
import { BillerFindBillingPeriodService } from '@app/biller/billing-period/application/find/biller-find-billing-period.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingPeriodHandler {
  constructor(private readonly findService: BillerFindBillingPeriodService) {}

  @Format(BillerBillingPeriodFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingPeriod> {
    const billingPeriod = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!billingPeriod) {
      throw new NotFoundException(`BillerBillingPeriod not found`);
    }

    return billingPeriod;
  }
}
