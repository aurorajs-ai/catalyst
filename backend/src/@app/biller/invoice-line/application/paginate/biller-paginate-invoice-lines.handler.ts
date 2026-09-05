/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateInvoiceLinesService } from '@app/biller/invoice-line/application/paginate/biller-paginate-invoice-lines.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateInvoiceLinesHandler {
  constructor(private readonly paginateService: BillerPaginateInvoiceLinesService) {}

  @Format(BillerInvoiceLineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
