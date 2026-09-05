/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice } from '@api/graphql';
import { BillerFindInvoiceService } from '@app/biller/invoice/application/find/biller-find-invoice.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindInvoiceHandler {
  constructor(private readonly findService: BillerFindInvoiceService) {}

  @Format(BillerInvoiceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoice> {
    const invoice = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!invoice) {
      throw new NotFoundException(`BillerInvoice not found`);
    }

    return invoice;
  }
}
