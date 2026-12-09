/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition } from '@api/graphql.js';
import { FiscalDeletePositionByIdService } from '@app/fiscal/position/application/delete/fiscal-delete-position-by-id.service.js';
import { FiscalFindPositionByIdService } from '@app/fiscal/position/application/find/fiscal-find-position-by-id.service.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalDeletePositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FiscalDeletePositionByIdService,
    private readonly findByIdService: FiscalFindPositionByIdService,
  ) {}

  @EmitEvent('fiscal.position.deleted')
  @Format(FiscalPositionFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalPosition> {
    const position = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!position) {
      throw new NotFoundException(`FiscalPosition with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return position;
  }
}
