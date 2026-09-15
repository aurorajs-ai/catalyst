/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerCreateBillingPeriodInput } from '@api/graphql';
import { BillerCreateBillingPeriodsService } from '@app/biller/billing-period/application/create/biller-create-billing-periods.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingPeriodsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingPeriodsService,
  ) {}

  @EmitEvent('biller.billingPeriod.created', { returnInputPayload: true })
  @ApplySchema({ schema: BillerBillingPeriodFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingPeriodInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
