/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerGetInvoiceLinesService } from '@app/biller/invoice-line/application/get/biller-get-invoice-lines.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetInvoiceLinesHandler {
  constructor(private readonly getService: BillerGetInvoiceLinesService) {}

  @Format(BillerInvoiceLineFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceLine[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
