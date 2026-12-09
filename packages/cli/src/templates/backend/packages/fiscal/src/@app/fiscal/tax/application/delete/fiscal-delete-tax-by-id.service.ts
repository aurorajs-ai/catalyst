/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalDrizzleTaxRepository } from '@app/fiscal/tax/infrastructure/drizzle/fiscal-drizzle-tax.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalDeleteTaxByIdService {
  constructor(private readonly repository: FiscalDrizzleTaxRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const tax = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(tax.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
