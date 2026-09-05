/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateBillingRunErrorsService } from '@app/biller/billing-run-error/application/paginate/biller-paginate-billing-run-errors.service';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateBillingRunErrorsHandler {
  constructor(private readonly paginateService: BillerPaginateBillingRunErrorsService) {}

  @Format(BillerBillingRunErrorFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
