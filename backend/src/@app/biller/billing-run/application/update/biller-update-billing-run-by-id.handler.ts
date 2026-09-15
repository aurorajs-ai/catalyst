/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun, BillerUpdateBillingRunByIdInput } from '@api/graphql';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run/application/find/biller-find-billing-run-by-id.service';
import { BillerUpdateBillingRunByIdService } from '@app/biller/billing-run/application/update/biller-update-billing-run-by-id.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateBillingRunByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateBillingRunByIdService,
    private readonly findByIdService: BillerFindBillingRunByIdService,
    private readonly findBillingCycleByIdService: BillerFindBillingCycleByIdService,
  ) {}

  @EmitEvent('biller.billingRun.updated')
  @ApplySchema({ schema: BillerBillingRunFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateBillingRunByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRun> {
    const billingRun = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!billingRun) {
      throw new NotFoundException(`BillerBillingRun with id: ${payload.id}, not found`);
    }

    // Checked only when the write actually moves the cycle — an update that leaves
    // billingCycleId untouched never reaches here. Existence only, never the active flag.
    if (payload.billingCycleId) {
      const billingCycle = await this.findBillingCycleByIdService.main(payload.billingCycleId);

      if (!billingCycle) {
        throw new NotFoundException(
          `BillerBillingCycle with id: ${payload.billingCycleId}, not found`,
        );
      }
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, billingRun);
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
