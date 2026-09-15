/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerCreateInvoiceInput } from '@api/graphql';
import { BillerCreateInvoicesService } from '@app/biller/invoice/application/create/biller-create-invoices.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateInvoicesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateInvoicesService,
  ) {}

  @EmitEvent('biller.invoice.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerInvoiceFieldSchema, operation: 'create' })
  async main(payload: BillerCreateInvoiceInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
