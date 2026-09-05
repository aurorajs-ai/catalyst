/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod } from '@api/graphql';
import { BillerGetBillingPeriodsService } from '@app/biller/billing-period/application/get/biller-get-billing-periods.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetBillingPeriodsHandler {
  constructor(private readonly getService: BillerGetBillingPeriodsService) {}

  @Format(BillerBillingPeriodFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingPeriod[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
