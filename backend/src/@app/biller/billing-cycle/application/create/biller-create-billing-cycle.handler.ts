/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle, BillerCreateBillingCycleInput } from '@api/graphql';
import { BillerCreateBillingCycleService } from '@app/biller/billing-cycle/application/create/biller-create-billing-cycle.service';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle/application/find/biller-find-billing-cycle-by-id.service';
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingCycleHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingCycleService,
    private readonly findByIdService: BillerFindBillingCycleByIdService,
  ) {}

  @EmitEvent('biller.billingCycle.created')
  @ApplySchema({ schema: BillerBillingCycleFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingCycleInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingCycle> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
