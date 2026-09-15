/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError, BillerUpdateBillingRunErrorByIdInput } from '@api/graphql';
import { BillerFindBillingRunErrorByIdService } from '@app/biller/billing-run-error/application/find/biller-find-billing-run-error-by-id.service';
import { BillerUpdateBillingRunErrorByIdService } from '@app/biller/billing-run-error/application/update/biller-update-billing-run-error-by-id.service';
import { BillerBillingRunErrorFieldSchema } from '@app/biller/billing-run-error/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateBillingRunErrorByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateBillingRunErrorByIdService,
    private readonly findByIdService: BillerFindBillingRunErrorByIdService,
  ) {}

  @EmitEvent('biller.billingRunError.updated')
  @ApplySchema({ schema: BillerBillingRunErrorFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateBillingRunErrorByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunError> {
    const billingRunError = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!billingRunError) {
      throw new NotFoundException(`BillerBillingRunError with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, billingRunError);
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
