/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { FiscalPosition, FiscalUpdatePositionByIdInput } from '@api/graphql.js';
import { FiscalFindPositionByIdService } from '@app/fiscal/position/application/find/fiscal-find-position-by-id.service.js';
import { FiscalUpdatePositionByIdService } from '@app/fiscal/position/application/update/fiscal-update-position-by-id.service.js';
import { FiscalPositionFieldSchema } from '@app/fiscal/position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalUpdatePositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FiscalUpdatePositionByIdService,
    private readonly findByIdService: FiscalFindPositionByIdService,
  ) {}

  @EmitEvent('fiscal.position.updated')
  @ApplySchema({ schema: FiscalPositionFieldSchema, operation: 'update' })
  async main(
    payload: FiscalUpdatePositionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalPosition> {
    const position = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!position) {
      throw new NotFoundException(`FiscalPosition with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, position);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
