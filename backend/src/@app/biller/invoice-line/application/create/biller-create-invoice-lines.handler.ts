/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerCreateInvoiceLineInput } from '@api/graphql';
import { BillerCreateInvoiceLinesService } from '@app/biller/invoice-line/application/create/biller-create-invoice-lines.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateInvoiceLinesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateInvoiceLinesService,
  ) {}

  @EmitEvent('biller.invoiceLine.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerInvoiceLineFieldSchema, operation: 'create' })
  async main(payload: BillerCreateInvoiceLineInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
