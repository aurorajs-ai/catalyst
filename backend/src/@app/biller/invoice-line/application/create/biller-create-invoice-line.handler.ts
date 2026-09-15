/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerCreateInvoiceLineInput, BillerInvoiceLine } from '@api/graphql';
import { BillerCreateInvoiceLineService } from '@app/biller/invoice-line/application/create/biller-create-invoice-line.service';
import { BillerFindInvoiceLineByIdService } from '@app/biller/invoice-line/application/find/biller-find-invoice-line-by-id.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateInvoiceLineHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateInvoiceLineService,
    private readonly findByIdService: BillerFindInvoiceLineByIdService,
  ) {}

  @EmitEvent('biller.invoiceLine.created')
  @ApplySchema({ schema: BillerInvoiceLineFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateInvoiceLineInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceLine> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
