/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateBillingPeriodsService } from '@app/biller/billing-period/application/paginate/biller-paginate-billing-periods.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateBillingPeriodsHandler {
  constructor(private readonly paginateService: BillerPaginateBillingPeriodsService) {}

  @Format(BillerBillingPeriodFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
