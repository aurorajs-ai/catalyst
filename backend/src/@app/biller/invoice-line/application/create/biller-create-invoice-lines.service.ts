/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerCreateInvoiceLineInput } from '@api/graphql';
import { BillerDrizzleInvoiceLineRepository } from '@app/biller/invoice-line/infrastructure/drizzle/biller-drizzle-invoice-line.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerCreateInvoiceLinesService {
  constructor(private readonly repository: BillerDrizzleInvoiceLineRepository) {}

  async main(payload: BillerCreateInvoiceLineInput[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
