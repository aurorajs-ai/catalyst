/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod } from '@api/graphql';
import { BillerDeleteBillingPeriodByIdService } from '@app/biller/billing-period/application/delete/biller-delete-billing-period-by-id.service';
import { BillerFindBillingPeriodByIdService } from '@app/biller/billing-period/application/find/biller-find-billing-period-by-id.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingPeriodByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteBillingPeriodByIdService,
    private readonly findByIdService: BillerFindBillingPeriodByIdService,
  ) {}

  @EmitEvent('biller.billingPeriod.deleted')
  @Format(BillerBillingPeriodFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingPeriod> {
    const billingPeriod = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!billingPeriod) {
      throw new NotFoundException(`BillerBillingPeriod with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return billingPeriod;
  }
}
