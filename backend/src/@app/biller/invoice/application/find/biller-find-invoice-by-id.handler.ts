/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice } from '@api/graphql';
import { BillerFindInvoiceByIdService } from '@app/biller/invoice/application/find/biller-find-invoice-by-id.service';
import { BillerInvoiceFieldSchema } from '@app/biller/invoice/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindInvoiceByIdHandler {
  constructor(private readonly findByIdService: BillerFindInvoiceByIdService) {}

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

    return invoice;
  }
}
