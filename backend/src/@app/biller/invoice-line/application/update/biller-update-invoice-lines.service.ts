/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerUpdateInvoiceLinesInput } from '@api/graphql';
import { BillerDrizzleInvoiceLineRepository } from '@app/biller/invoice-line/infrastructure/drizzle/biller-drizzle-invoice-line.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateInvoiceLinesService {
  constructor(private readonly repository: BillerDrizzleInvoiceLineRepository) {}

  async main(
    payload: BillerUpdateInvoiceLinesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
