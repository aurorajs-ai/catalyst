/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod, BillerCreateBillingPeriodInput } from '@api/graphql';
import { BillerCreateBillingPeriodService } from '@app/biller/billing-period/application/create/biller-create-billing-period.service';
import { BillerFindBillingPeriodByIdService } from '@app/biller/billing-period/application/find/biller-find-billing-period-by-id.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerCreateBillingPeriodHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: BillerCreateBillingPeriodService,
    private readonly findByIdService: BillerFindBillingPeriodByIdService,
  ) {}

  @EmitEvent('biller.billingPeriod.created')
  @ApplySchema({ schema: BillerBillingPeriodFieldSchema, operation: 'create' })
  async main(
    payload: BillerCreateBillingPeriodInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingPeriod> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
