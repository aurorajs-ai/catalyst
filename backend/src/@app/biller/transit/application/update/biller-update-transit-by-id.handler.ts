/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { BillerTransit, BillerUpdateTransitByIdInput } from '@api/graphql';
import { BillerFindTransitByIdService } from '@app/biller/transit/application/find/biller-find-transit-by-id.service';
import { BillerUpdateTransitByIdService } from '@app/biller/transit/application/update/biller-update-transit-by-id.service';
import { BillerTransitFieldSchema } from '@app/biller/transit/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateTransitByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateTransitByIdService,
    private readonly findByIdService: BillerFindTransitByIdService,
  ) {}

  @EmitEvent('biller.transit.updated')
  @ApplySchema({ schema: BillerTransitFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateTransitByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerTransit> {
    const transit = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!transit) {
      throw new NotFoundException(`BillerTransit with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, transit);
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
