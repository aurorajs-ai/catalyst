/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalCreateTaxPositionInput, FiscalTaxPosition } from '@api/graphql.js';
import { FiscalCreateTaxPositionService } from '@app/fiscal/tax-position/application/create/fiscal-create-tax-position.service.js';
import { FiscalFindTaxPositionByIdService } from '@app/fiscal/tax-position/application/find/fiscal-find-tax-position-by-id.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalCreateTaxPositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FiscalCreateTaxPositionService,
    private readonly findByIdService: FiscalFindTaxPositionByIdService,
  ) {}

  @EmitEvent('fiscal.taxPosition.created')
  @ApplySchema({ schema: FiscalTaxPositionFieldSchema, operation: 'create' })
  async main(
    payload: FiscalCreateTaxPositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.taxId, payload.positionId, {}, handlerMeta);
  }
}
