/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateBillingRunsService } from '@app/biller/billing-run/application/paginate/biller-paginate-billing-runs.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateBillingRunsHandler {
  constructor(private readonly paginateService: BillerPaginateBillingRunsService) {}

  @Format(BillerBillingRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
