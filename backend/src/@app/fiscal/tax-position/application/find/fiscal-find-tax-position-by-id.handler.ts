/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalFindTaxPositionByIdService } from '@app/fiscal/tax-position/application/find/fiscal-find-tax-position-by-id.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FiscalFindTaxPositionByIdHandler {
  constructor(private readonly findByIdService: FiscalFindTaxPositionByIdService) {}

  @Format(FiscalTaxPositionFieldSchema)
  async main(
    taxId: string,
    positionId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition> {
    const taxPosition = await this.findByIdService.main(taxId, positionId, constraint, handlerMeta);

    if (!taxPosition) {
      throw new NotFoundException(
        `FiscalTaxPosition with taxId: ${taxId}, positionId: ${positionId}, not found`,
      );
    }

    return taxPosition;
  }
}
