/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle, BillerUpdateBillingCyclesInput } from '@api/graphql';
import { BillerGetBillingCyclesService } from '@app/biller/billing-cycle/application/get/biller-get-billing-cycles.service';
import { BillerUpdateBillingCyclesService } from '@app/biller/billing-cycle/application/update/biller-update-billing-cycles.service';
import { BillerBillingCycleFieldSchema } from '@app/biller/billing-cycle/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateBillingCyclesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateBillingCyclesService,
    private readonly getService: BillerGetBillingCyclesService,
  ) {}

  @EmitEvent('biller.billingCycle.updated')
  @ApplySchema({ schema: BillerBillingCycleFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateBillingCyclesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingCycle[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
