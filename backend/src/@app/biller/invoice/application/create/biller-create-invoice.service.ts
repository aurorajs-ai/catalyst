/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerDrizzleInvoiceRepository } from '@app/biller/invoice/infrastructure/drizzle/biller-drizzle-invoice.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BillerCreateInvoicePayload } from '../biller-invoice.payload-types';

@Injectable()
export class BillerCreateInvoiceService {
  constructor(private readonly repository: BillerDrizzleInvoiceRepository) {}

  async main(payload: BillerCreateInvoicePayload, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
