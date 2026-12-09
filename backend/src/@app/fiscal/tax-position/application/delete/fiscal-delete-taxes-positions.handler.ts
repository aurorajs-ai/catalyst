/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalDeleteTaxesPositionsService } from '@app/fiscal/tax-position/application/delete/fiscal-delete-taxes-positions.service.js';
import { FiscalGetTaxesPositionsService } from '@app/fiscal/tax-position/application/get/fiscal-get-taxes-positions.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalDeleteTaxesPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FiscalDeleteTaxesPositionsService,
    private readonly getService: FiscalGetTaxesPositionsService,
  ) {}

  @EmitEvent('fiscal.taxPosition.deleted')
  @Format(FiscalTaxPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition[]> {
    const taxesPositions = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return taxesPositions;
  }
}
