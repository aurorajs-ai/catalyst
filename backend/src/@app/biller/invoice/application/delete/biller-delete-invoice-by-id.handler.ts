/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice } from '@api/graphql';
import { BillerDeleteInvoiceByIdService } from '@app/biller/invoice/application/delete/biller-delete-invoice-by-id.service';
import { BillerFindInvoiceByIdService } from '@app/biller/invoice/application/find/biller-find-invoice-by-id.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteInvoiceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteInvoiceByIdService,
    private readonly findByIdService: BillerFindInvoiceByIdService,
  ) {}

  @EmitEvent('biller.invoice.deleted')
  @Format(BillerInvoiceFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoice> {
    const invoice = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!invoice) {
      throw new NotFoundException(`BillerInvoice with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return invoice;
  }
}
