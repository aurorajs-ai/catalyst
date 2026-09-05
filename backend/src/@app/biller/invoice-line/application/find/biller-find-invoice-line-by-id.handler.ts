/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerFindInvoiceLineByIdService } from '@app/biller/invoice-line/application/find/biller-find-invoice-line-by-id.service';
import { BillerInvoiceLineFieldSchema } from '@app/biller/invoice-line/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindInvoiceLineByIdHandler {
  constructor(private readonly findByIdService: BillerFindInvoiceLineByIdService) {}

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

    return invoiceLine;
  }
}
