/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateInvoicesService } from '@app/biller/invoice/application/paginate/biller-paginate-invoices.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateInvoicesHandler {
  constructor(private readonly paginateService: BillerPaginateInvoicesService) {}

  @Format(BillerInvoiceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
