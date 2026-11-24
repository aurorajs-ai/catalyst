/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalDrizzleTaxPositionRepository } from '@app/fiscal/tax-position/infrastructure/drizzle/fiscal-drizzle-tax-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalFindTaxPositionByIdService {
  constructor(private readonly repository: FiscalDrizzleTaxPositionRepository) {}

  async main(
    taxId: string,
    positionId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition> {
    const taxPosition = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        taxId: taxId,
        positionId: positionId,
      },
    });

    return taxPosition;
  }
}
