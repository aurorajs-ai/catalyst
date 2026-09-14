/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerDeleteBillingCycleByIdService } from '@app/biller/billing-cycle/application/delete/biller-delete-billing-cycle-by-id.service';
import { BillerFindBillingCycleByIdService } from '@app/biller/billing-cycle/application/find/biller-find-billing-cycle-by-id.service';
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingCycleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: BillerDeleteBillingCycleByIdService,
    private readonly findByIdService: BillerFindBillingCycleByIdService,
  ) {}

  @EmitEvent('biller.billingCycle.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return billingCycle;
  }
}
