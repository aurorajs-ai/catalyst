/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalDrizzleTaxPositionRepository } from '@app/fiscal/tax-position/infrastructure/drizzle/fiscal-drizzle-tax-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalDeleteTaxPositionByIdService {
  constructor(private readonly repository: FiscalDrizzleTaxPositionRepository) {}

  async main(
    taxId: string,
    positionId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const taxPosition = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        taxId: taxId,
        positionId: positionId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        taxId: taxPosition.taxId,
        positionId: taxPosition.positionId,
      },
    });
  }
}
