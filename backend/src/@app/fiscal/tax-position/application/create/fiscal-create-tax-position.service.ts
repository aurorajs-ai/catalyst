/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalCreateTaxPositionInput, FiscalTaxPosition } from '@api/graphql.js';
import { FiscalDrizzleTaxPositionRepository } from '@app/fiscal/tax-position/infrastructure/drizzle/fiscal-drizzle-tax-position.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalCreateTaxPositionService {
  constructor(private readonly repository: FiscalDrizzleTaxPositionRepository) {}

  async main(payload: FiscalCreateTaxPositionInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: FiscalTaxPosition) => ({
        where: {
          taxId: { eq: aggregate.taxId },
          positionId: { eq: aggregate.positionId },
        },
      }),
    });
  }
}
