/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalCreateTaxInput } from '@api/graphql.js';
import { FiscalDrizzleTaxRepository } from '@app/fiscal/tax/infrastructure/drizzle/fiscal-drizzle-tax.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalCreateTaxService {
  constructor(private readonly repository: FiscalDrizzleTaxRepository) {}

  async main(payload: FiscalCreateTaxInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
