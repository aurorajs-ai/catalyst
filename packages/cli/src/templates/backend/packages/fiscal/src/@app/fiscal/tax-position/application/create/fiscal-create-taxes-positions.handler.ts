/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalCreateTaxPositionInput } from '@api/graphql.js';
import { FiscalCreateTaxesPositionsService } from '@app/fiscal/tax-position/application/create/fiscal-create-taxes-positions.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalCreateTaxesPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FiscalCreateTaxesPositionsService,
  ) {}

  @EmitEvent('fiscal.taxPosition.created', { returnInputPayload: true })
  @ApplySchema({ schema: FiscalTaxPositionFieldSchema, operation: 'create' })
  async main(payload: FiscalCreateTaxPositionInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
