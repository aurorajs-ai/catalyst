/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalDrizzleTaxPositionRepository } from '@app/fiscal/tax-position/infrastructure/drizzle/fiscal-drizzle-tax-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalDeleteTaxesPositionsService {
  constructor(private readonly repository: FiscalDrizzleTaxPositionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const taxesPositions = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (taxesPositions.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
