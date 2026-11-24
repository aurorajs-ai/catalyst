/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalDrizzleTaxPositionRepository } from '@app/fiscal/tax-position/infrastructure/drizzle/fiscal-drizzle-tax-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalGetTaxesPositionsService {
  constructor(private readonly repository: FiscalDrizzleTaxPositionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition[]> {
    const rows = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return rows;
  }
}
