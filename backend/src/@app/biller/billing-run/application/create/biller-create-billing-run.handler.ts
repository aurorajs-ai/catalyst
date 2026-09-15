/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun, BillerCreateBillingRunInput } from '@api/graphql';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle';
import { BillerCreateBillingRunService } from '@app/biller/billing-run/application/create/biller-create-billing-run.service';
import { BillerFindBillingRunByIdService } from '@app/biller/billing-run/application/find/biller-find-billing-run-by-id.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingRunHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingRunService,
    private readonly findByIdService: BillerFindBillingRunByIdService,
    private readonly findBillingCycleByIdService: BillerFindBillingCycleByIdService,
  ) {}

  @EmitEvent('biller.billingRun.created')
  @ApplySchema({ schema: BillerBillingRunFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingRunInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRun> {
    // No relationship in this bounded context reaches Postgres as a foreign key, so this direct
    // CRUD path needs the same existence guard the launch flow already applies before creating a
    // run bound to a dangling cycle id. Existence only, never the active flag.
    const billingCycle = await this.findBillingCycleByIdService.main(payload.billingCycleId);

    if (!billingCycle) {
      throw new NotFoundException(
        `BillerBillingCycle with id: ${payload.billingCycleId}, not found`,
      );
    }

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
