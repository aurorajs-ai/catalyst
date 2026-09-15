/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerCharge, BillerUpdateChargeByIdInput } from '@api/graphql';
import { BillerFindChargeByIdService } from '@app/biller/charge/application/find/biller-find-charge-by-id.service';
import { BillerUpdateChargeByIdService } from '@app/biller/charge/application/update/biller-update-charge-by-id.service';
import { BillerChargeFieldSchema } from '@app/biller/charge/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateChargeByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateChargeByIdService,
    private readonly findByIdService: BillerFindChargeByIdService,
  ) {}

  @EmitEvent('biller.charge.updated')
  @ApplySchema({ schema: BillerChargeFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateChargeByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCharge> {
    const charge = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!charge) {
      throw new NotFoundException(`BillerCharge with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, charge);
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
