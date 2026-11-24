/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalUpdateTaxByIdInput } from '@api/graphql.js';
import { FiscalDrizzleTaxRepository } from '@app/fiscal/tax/infrastructure/drizzle/fiscal-drizzle-tax.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalUpdateTaxByIdService {
  constructor(private readonly repository: FiscalDrizzleTaxRepository) {}

  async main(
    payload: FiscalUpdateTaxByIdInput,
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
