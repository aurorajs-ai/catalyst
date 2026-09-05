/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod } from '@api/graphql';
import { BillerFindBillingPeriodByIdService } from '@app/biller/billing-period/application/find/biller-find-billing-period-by-id.service';
import { BillerBillingPeriodFieldSchema } from '@app/biller/billing-period/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingPeriodByIdHandler {
  constructor(private readonly findByIdService: BillerFindBillingPeriodByIdService) {}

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

    return billingPeriod;
  }
}
