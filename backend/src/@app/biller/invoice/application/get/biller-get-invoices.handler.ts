/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice } from '@api/graphql';
import { BillerGetInvoicesService } from '@app/biller/invoice/application/get/biller-get-invoices.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetInvoicesHandler {
  constructor(private readonly getService: BillerGetInvoicesService) {}

  @Format(BillerInvoiceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoice[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
