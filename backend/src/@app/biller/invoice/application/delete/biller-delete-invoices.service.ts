/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerDrizzleInvoiceRepository } from '@app/biller/invoice/infrastructure/drizzle/biller-drizzle-invoice.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteInvoicesService {
  constructor(private readonly repository: BillerDrizzleInvoiceRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const invoices = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (invoices.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
