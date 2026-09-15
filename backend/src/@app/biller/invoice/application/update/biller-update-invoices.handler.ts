/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice, BillerUpdateInvoicesInput } from '@api/graphql';
import { BillerGetInvoicesService } from '@app/biller/invoice/application/get/biller-get-invoices.service';
import { BillerUpdateInvoicesService } from '@app/biller/invoice/application/update/biller-update-invoices.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateInvoicesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateInvoicesService,
    private readonly getService: BillerGetInvoicesService,
  ) {}

  @EmitEvent('biller.invoice.updated')
  @ApplySchema({ schema: BillerInvoiceFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateInvoicesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoice[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
