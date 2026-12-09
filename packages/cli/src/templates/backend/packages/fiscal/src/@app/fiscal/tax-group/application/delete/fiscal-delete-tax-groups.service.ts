/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalDrizzleTaxGroupRepository } from '@app/fiscal/tax-group/infrastructure/drizzle/fiscal-drizzle-tax-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalDeleteTaxGroupsService {
  constructor(private readonly repository: FiscalDrizzleTaxGroupRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const taxGroups = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (taxGroups.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
