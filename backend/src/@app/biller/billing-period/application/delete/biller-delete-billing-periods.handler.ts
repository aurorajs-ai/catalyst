/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod } from '@api/graphql';
import { BillerDeleteBillingPeriodsService } from '@app/biller/billing-period/application/delete/biller-delete-billing-periods.service';
import { BillerGetBillingPeriodsService } from '@app/biller/billing-period/application/get/biller-get-billing-periods.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingPeriodsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteBillingPeriodsService,
    private readonly getService: BillerGetBillingPeriodsService,
  ) {}

  @EmitEvent('biller.billingPeriod.deleted')
  @Format(BillerBillingPeriodFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingPeriod[]> {
    const billingPeriods = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return billingPeriods;
  }
}
