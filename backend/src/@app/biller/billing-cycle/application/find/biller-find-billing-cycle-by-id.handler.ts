/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle/application/find/biller-find-billing-cycle-by-id.service';
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingCycleByIdHandler {
  constructor(private readonly findByIdService: BillerFindBillingCycleByIdService) {}

  @Format(BillerBillingCycleFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingCycle> {
    const billingCycle = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!billingCycle) {
      throw new NotFoundException(`BillerBillingCycle with id: ${id}, not found`);
    }

    return billingCycle;
  }
}
