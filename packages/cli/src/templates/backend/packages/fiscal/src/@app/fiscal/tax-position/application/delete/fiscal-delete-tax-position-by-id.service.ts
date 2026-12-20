/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalDrizzleTaxPositionRepository } from '@app/fiscal/tax-position/infrastructure/drizzle/fiscal-drizzle-tax-position.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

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

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!taxPosition) throw new NotFoundException('FiscalTaxPosition not found');

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        taxId: taxId,
        positionId: positionId,
      },
    });
  }
}
