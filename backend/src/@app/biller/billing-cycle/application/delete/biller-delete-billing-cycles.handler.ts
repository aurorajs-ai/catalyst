/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerDeleteBillingCyclesService } from '@app/biller/billing-cycle/application/delete/biller-delete-billing-cycles.service';
import { BillerGetBillingCyclesService } from '@app/biller/billing-cycle/application/get/biller-get-billing-cycles.service';
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingCyclesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteBillingCyclesService,
    private readonly getService: BillerGetBillingCyclesService,
  ) {}

  @EmitEvent('biller.billingCycle.deleted')
  @Format(BillerBillingCycleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingCycle[]> {
    const billingCycles = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return billingCycles;
  }
}
