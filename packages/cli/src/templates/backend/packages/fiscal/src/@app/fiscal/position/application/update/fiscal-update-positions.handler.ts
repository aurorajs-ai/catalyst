/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition, FiscalUpdatePositionsInput } from '@api/graphql.js';
import { FiscalGetPositionsService } from '@app/fiscal/position/application/get/fiscal-get-positions.service.js';
import { FiscalUpdatePositionsService } from '@app/fiscal/position/application/update/fiscal-update-positions.service.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalUpdatePositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FiscalUpdatePositionsService,
    private readonly getService: FiscalGetPositionsService,
  ) {}

  @EmitEvent('fiscal.position.updated')
  @ApplySchema({ schema: FiscalPositionFieldSchema, operation: 'update' })
  async main(
    payload: FiscalUpdatePositionsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalPosition[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
