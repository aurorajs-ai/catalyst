/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerDeleteInvoiceLineByIdService } from '@app/biller/invoice-line/application/delete/biller-delete-invoice-line-by-id.service';
import { BillerFindInvoiceLineByIdService } from '@app/biller/invoice-line/application/find/biller-find-invoice-line-by-id.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteInvoiceLineByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteInvoiceLineByIdService,
    private readonly findByIdService: BillerFindInvoiceLineByIdService,
  ) {}

  @EmitEvent('biller.invoiceLine.deleted')
  @Format(BillerInvoiceLineFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceLine> {
    const invoiceLine = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!invoiceLine) {
      throw new NotFoundException(`BillerInvoiceLine with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return invoiceLine;
  }
}
