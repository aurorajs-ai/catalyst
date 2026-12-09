/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition, FiscalUpdateTaxesPositionsInput } from '@api/graphql.js';
import { FiscalGetTaxesPositionsService } from '@app/fiscal/tax-position/application/get/fiscal-get-taxes-positions.service.js';
import { FiscalUpdateTaxesPositionsService } from '@app/fiscal/tax-position/application/update/fiscal-update-taxes-positions.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalUpdateTaxesPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FiscalUpdateTaxesPositionsService,
    private readonly getService: FiscalGetTaxesPositionsService,
  ) {}

  @EmitEvent('fiscal.taxPosition.updated')
  @ApplySchema({ schema: FiscalTaxPositionFieldSchema, operation: 'update' })
  async main(
    payload: FiscalUpdateTaxesPositionsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
