/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerDrizzleInvoiceLineRepository } from '@app/biller/invoice-line/infrastructure/drizzle/biller-drizzle-invoice-line.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteInvoiceLineByIdService {
  constructor(private readonly repository: BillerDrizzleInvoiceLineRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const invoiceLine = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(invoiceLine.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
