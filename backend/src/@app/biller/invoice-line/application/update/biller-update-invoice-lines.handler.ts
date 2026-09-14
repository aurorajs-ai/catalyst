/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine, BillerUpdateInvoiceLinesInput } from '@api/graphql';
import { BillerGetInvoiceLinesService } from '@app/biller/invoice-line/application/get/biller-get-invoice-lines.service';
import { BillerUpdateInvoiceLinesService } from '@app/biller/invoice-line/application/update/biller-update-invoice-lines.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateInvoiceLinesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateInvoiceLinesService,
    private readonly getService: BillerGetInvoiceLinesService,
  ) {}

  @EmitEvent('biller.invoiceLine.updated')
  @ApplySchema({ schema: BillerInvoiceLineFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateInvoiceLinesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceLine[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
