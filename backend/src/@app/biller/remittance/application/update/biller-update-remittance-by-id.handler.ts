/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerRemittance, BillerUpdateRemittanceByIdInput } from '@api/graphql';
import { BillerFindRemittanceByIdService } from '@app/biller/remittance/application/find/biller-find-remittance-by-id.service';
import { BillerUpdateRemittanceByIdService } from '@app/biller/remittance/application/update/biller-update-remittance-by-id.service';
import { BillerRemittanceFieldSchema } from '@app/biller/remittance/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateRemittanceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateRemittanceByIdService,
    private readonly findByIdService: BillerFindRemittanceByIdService,
  ) {}

  @EmitEvent('biller.remittance.updated')
  @ApplySchema({ schema: BillerRemittanceFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateRemittanceByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerRemittance> {
    const remittance = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!remittance) {
      throw new NotFoundException(`BillerRemittance with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, remittance);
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
