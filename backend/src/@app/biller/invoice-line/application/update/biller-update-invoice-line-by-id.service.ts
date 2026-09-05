/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerUpdateInvoiceLineByIdInput } from '@api/graphql';
import { BillerDrizzleInvoiceLineRepository } from '@app/biller/invoice-line/infrastructure/drizzle/biller-drizzle-invoice-line.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateInvoiceLineByIdService {
  constructor(private readonly repository: BillerDrizzleInvoiceLineRepository) {}

  async main(
    payload: BillerUpdateInvoiceLineByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
