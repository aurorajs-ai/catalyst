/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition } from '@api/graphql.js';
import { FiscalDeletePositionsService } from '@app/fiscal/position/application/delete/fiscal-delete-positions.service.js';
import { FiscalGetPositionsService } from '@app/fiscal/position/application/get/fiscal-get-positions.service.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalDeletePositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FiscalDeletePositionsService,
    private readonly getService: FiscalGetPositionsService,
  ) {}

  @EmitEvent('fiscal.position.deleted')
  @Format(FiscalPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalPosition[]> {
    const positions = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return positions;
  }
}
