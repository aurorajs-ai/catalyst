/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun, BillerUpdateBillingRunsInput } from '@api/graphql';
import { BillerGetBillingRunsService } from '@app/biller/billing-run/application/get/biller-get-billing-runs.service';
import { BillerUpdateBillingRunsService } from '@app/biller/billing-run/application/update/biller-update-billing-runs.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateBillingRunsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateBillingRunsService,
    private readonly getService: BillerGetBillingRunsService,
  ) {}

  @EmitEvent('biller.billingRun.updated')
  @ApplySchema({ schema: BillerBillingRunFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateBillingRunsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRun[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
