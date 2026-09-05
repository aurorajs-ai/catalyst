/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun } from '@api/graphql';
import { BillerDeleteBillingRunsService } from '@app/biller/billing-run/application/delete/biller-delete-billing-runs.service';
import { BillerGetBillingRunsService } from '@app/biller/billing-run/application/get/biller-get-billing-runs.service';
import { BillerBillingRunFieldSchema } from '@app/biller/billing-run/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingRunsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteBillingRunsService,
    private readonly getService: BillerGetBillingRunsService,
  ) {}

  @EmitEvent('biller.billingRun.deleted')
  @Format(BillerBillingRunFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRun[]> {
    const billingRuns = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return billingRuns;
  }
}
