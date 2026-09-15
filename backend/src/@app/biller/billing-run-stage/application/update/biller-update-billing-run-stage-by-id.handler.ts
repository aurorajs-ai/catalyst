/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage, BillerUpdateBillingRunStageByIdInput } from '@api/graphql';
import { BillerFindBillingRunStageByIdService } from '@app/biller/billing-run-stage/application/find/biller-find-billing-run-stage-by-id.service';
import { BillerUpdateBillingRunStageByIdService } from '@app/biller/billing-run-stage/application/update/biller-update-billing-run-stage-by-id.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateBillingRunStageByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateBillingRunStageByIdService,
    private readonly findByIdService: BillerFindBillingRunStageByIdService,
  ) {}

  @EmitEvent('biller.billingRunStage.updated')
  @ApplySchema({ schema: BillerBillingRunStageFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateBillingRunStageByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStage> {
    const billingRunStage = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!billingRunStage) {
      throw new NotFoundException(`BillerBillingRunStage with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, billingRunStage);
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
