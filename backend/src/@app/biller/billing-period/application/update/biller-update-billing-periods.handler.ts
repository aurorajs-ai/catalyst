/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod, BillerUpdateBillingPeriodsInput } from '@api/graphql';
import { BillerGetBillingPeriodsService } from '@app/biller/billing-period/application/get/biller-get-billing-periods.service';
import { BillerUpdateBillingPeriodsService } from '@app/biller/billing-period/application/update/biller-update-billing-periods.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateBillingPeriodsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateBillingPeriodsService,
    private readonly getService: BillerGetBillingPeriodsService,
  ) {}

  @EmitEvent('biller.billingPeriod.updated')
  @ApplySchema({ schema: BillerBillingPeriodFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateBillingPeriodsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingPeriod[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
