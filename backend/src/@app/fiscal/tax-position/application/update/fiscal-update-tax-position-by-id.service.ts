/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalUpdateTaxPositionByIdInput } from '@api/graphql.js';
import { FiscalDrizzleTaxPositionRepository } from '@app/fiscal/tax-position/infrastructure/drizzle/fiscal-drizzle-tax-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalUpdateTaxPositionByIdService {
  constructor(private readonly repository: FiscalDrizzleTaxPositionRepository) {}

  async main(
    payload: FiscalUpdateTaxPositionByIdInput,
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
