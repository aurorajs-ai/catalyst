/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod, BillerUpdateBillingPeriodByIdInput } from '@api/graphql';
import { BillerFindBillingPeriodByIdService } from '@app/biller/billing-period/application/find/biller-find-billing-period-by-id.service';
import { BillerUpdateBillingPeriodByIdService } from '@app/biller/billing-period/application/update/biller-update-billing-period-by-id.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateBillingPeriodByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateBillingPeriodByIdService,
    private readonly findByIdService: BillerFindBillingPeriodByIdService,
  ) {}

  @EmitEvent('biller.billingPeriod.updated')
  @ApplySchema({ schema: BillerBillingPeriodFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateBillingPeriodByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingPeriod> {
    const billingPeriod = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!billingPeriod) {
      throw new NotFoundException(`BillerBillingPeriod with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, billingPeriod);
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
