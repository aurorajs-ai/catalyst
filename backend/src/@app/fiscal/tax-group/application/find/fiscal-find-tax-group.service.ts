/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalDrizzleTaxGroupRepository } from '@app/fiscal/tax-group/infrastructure/drizzle/fiscal-drizzle-tax-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalFindTaxGroupService {
  constructor(private readonly repository: FiscalDrizzleTaxGroupRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxGroup> {
    const taxGroup = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return taxGroup;
  }
}
