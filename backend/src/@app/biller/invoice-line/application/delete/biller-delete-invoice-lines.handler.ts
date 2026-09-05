/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerDeleteInvoiceLinesService } from '@app/biller/invoice-line/application/delete/biller-delete-invoice-lines.service';
import { BillerGetInvoiceLinesService } from '@app/biller/invoice-line/application/get/biller-get-invoice-lines.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteInvoiceLinesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteInvoiceLinesService,
    private readonly getService: BillerGetInvoiceLinesService,
  ) {}

  @EmitEvent('biller.invoiceLine.deleted')
  @Format(BillerInvoiceLineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceLine[]> {
    const invoiceLines = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return invoiceLines;
  }
}
