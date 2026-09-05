/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerFindInvoiceLineService } from '@app/biller/invoice-line/application/find/biller-find-invoice-line.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindInvoiceLineHandler {
  constructor(private readonly findService: BillerFindInvoiceLineService) {}

  @Format(BillerInvoiceLineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceLine> {
    const invoiceLine = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!invoiceLine) {
      throw new NotFoundException(`BillerInvoiceLine not found`);
    }

    return invoiceLine;
  }
}
