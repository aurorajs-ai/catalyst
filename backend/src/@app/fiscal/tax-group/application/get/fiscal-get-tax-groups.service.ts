/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalDrizzleTaxGroupRepository } from '@app/fiscal/tax-group/infrastructure/drizzle/fiscal-drizzle-tax-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalGetTaxGroupsService {
  constructor(private readonly repository: FiscalDrizzleTaxGroupRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxGroup[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
