/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerCreateBillingCycleInput } from '@api/graphql';
import { BillerCreateBillingCyclesService } from '@app/biller/billing-cycle/application/create/biller-create-billing-cycles.service';
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingCyclesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingCyclesService,
  ) {}

  @EmitEvent('biller.billingCycle.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerBillingCycleFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingCycleInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
