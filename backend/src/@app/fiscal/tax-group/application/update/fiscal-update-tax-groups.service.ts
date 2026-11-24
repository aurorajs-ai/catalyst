/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalUpdateTaxGroupsInput } from '@api/graphql.js';
import { FiscalDrizzleTaxGroupRepository } from '@app/fiscal/tax-group/infrastructure/drizzle/fiscal-drizzle-tax-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalUpdateTaxGroupsService {
  constructor(private readonly repository: FiscalDrizzleTaxGroupRepository) {}

  async main(
    payload: FiscalUpdateTaxGroupsInput,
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
