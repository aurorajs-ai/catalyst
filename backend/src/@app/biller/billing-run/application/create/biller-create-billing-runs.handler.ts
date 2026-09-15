/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerCreateBillingRunInput } from '@api/graphql';
import { BillerGetBillingCyclesService } from '@app/biller/billing-cycle';
import { BillerCreateBillingRunsService } from '@app/biller/billing-run/application/create/biller-create-billing-runs.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingRunsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingRunsService,
    private readonly getBillingCyclesService: BillerGetBillingCyclesService,
  ) {}

  @EmitEvent('biller.billingRun.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerBillingRunFieldSchema, operation: 'create' })
  async main(payload: BillerCreateBillingRunInput[], handlerMeta?: HandlerMeta): Promise<boolean> {
    // Same invariant as the single-create path (existence only, never isActive), batched: every
    // DISTINCT billing cycle the payload references is checked in ONE call rather than one per row.
    const billingCycleIds = [...new Set(payload.map((run) => run.billingCycleId))];
    const billingCycles = await this.getBillingCyclesService.main({
      where: { id: { in: billingCycleIds } },
    });
    const foundIds = new Set(billingCycles.map((billingCycle) => billingCycle.id));
    const missingIds = billingCycleIds.filter((id) => !foundIds.has(id));

    if (missingIds.length > 0) {
      throw new NotFoundException(
        `BillerBillingCycle with id: ${missingIds.join(', ')}, not found`,
      );
    }

    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
