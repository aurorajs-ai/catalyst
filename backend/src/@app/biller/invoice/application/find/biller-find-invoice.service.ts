/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice } from '@api/graphql';
import { BillerDrizzleInvoiceRepository } from '@app/biller/invoice/infrastructure/drizzle/biller-drizzle-invoice.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindInvoiceService {
  constructor(private readonly repository: BillerDrizzleInvoiceRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoice> {
    const invoice = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return invoice;
  }
}
