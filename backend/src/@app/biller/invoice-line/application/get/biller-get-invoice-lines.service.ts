/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerDrizzleInvoiceLineRepository } from '@app/biller/invoice-line/infrastructure/drizzle/biller-drizzle-invoice-line.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetInvoiceLinesService {
  constructor(private readonly repository: BillerDrizzleInvoiceLineRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerInvoiceLine[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
