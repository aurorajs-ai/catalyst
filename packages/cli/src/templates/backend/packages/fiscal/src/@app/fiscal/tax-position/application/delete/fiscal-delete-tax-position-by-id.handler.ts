/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalDeleteTaxPositionByIdService } from '@app/fiscal/tax-position/application/delete/fiscal-delete-tax-position-by-id.service.js';
import { FiscalFindTaxPositionByIdService } from '@app/fiscal/tax-position/application/find/fiscal-find-tax-position-by-id.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalDeleteTaxPositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FiscalDeleteTaxPositionByIdService,
    private readonly findByIdService: FiscalFindTaxPositionByIdService,
  ) {}

  @EmitEvent('fiscal.taxPosition.deleted')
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

    await this.deleteByIdService.main(taxId, positionId, constraint, handlerMeta);

    return taxPosition;
  }
}
