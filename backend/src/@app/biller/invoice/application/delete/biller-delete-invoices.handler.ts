/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice } from '@api/graphql';
import { BillerDeleteInvoicesService } from '@app/biller/invoice/application/delete/biller-delete-invoices.service';
import { BillerGetInvoicesService } from '@app/biller/invoice/application/get/biller-get-invoices.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteInvoicesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteInvoicesService,
    private readonly getService: BillerGetInvoicesService,
  ) {}

  @EmitEvent('biller.invoice.deleted')
  @Format(BillerInvoiceFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoice[]> {
    const invoices = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return invoices;
  }
}
