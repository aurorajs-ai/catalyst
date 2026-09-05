/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerDrizzleInvoiceRepository } from '@app/biller/invoice/infrastructure/drizzle/biller-drizzle-invoice.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BillerUpdateInvoiceByIdPayload } from '../biller-invoice.payload-types';

@Injectable()
export class BillerUpdateInvoiceByIdService {
  constructor(private readonly repository: BillerDrizzleInvoiceRepository) {}

  async main(
    payload: BillerUpdateInvoiceByIdPayload,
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
