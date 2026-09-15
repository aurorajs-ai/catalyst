/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerCreateInvoiceInput, BillerInvoice } from '@api/graphql';
import { BillerCreateInvoiceService } from '@app/biller/invoice/application/create/biller-create-invoice.service';
import { BillerFindInvoiceByIdService } from '@app/biller/invoice/application/find/biller-find-invoice-by-id.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateInvoiceHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateInvoiceService,
    private readonly findByIdService: BillerFindInvoiceByIdService,
  ) {}

  @EmitEvent('biller.invoice.created')
  @ApplySchema({ schema: BillerInvoiceFieldSchema, operation: 'create' })
  async main(payload: BillerCreateInvoiceInput, handlerMeta?: HandlerMeta): Promise<BillerInvoice> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
