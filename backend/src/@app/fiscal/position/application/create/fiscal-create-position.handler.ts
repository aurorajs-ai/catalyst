/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalCreatePositionInput, FiscalPosition } from '@api/graphql.js';
import { FiscalCreatePositionService } from '@app/fiscal/position/application/create/fiscal-create-position.service.js';
import { FiscalFindPositionByIdService } from '@app/fiscal/position/application/find/fiscal-find-position-by-id.service.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalCreatePositionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FiscalCreatePositionService,
    private readonly findByIdService: FiscalFindPositionByIdService,
  ) {}

  @EmitEvent('fiscal.position.created')
  @ApplySchema({ schema: FiscalPositionFieldSchema, operation: 'create' })
  async main(
    payload: FiscalCreatePositionInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalPosition> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
