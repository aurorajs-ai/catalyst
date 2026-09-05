/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage } from '@api/graphql';
import { BillerDeleteBillingRunStagesService } from '@app/biller/billing-run-stage/application/delete/biller-delete-billing-run-stages.service';
import { BillerGetBillingRunStagesService } from '@app/biller/billing-run-stage/application/get/biller-get-billing-run-stages.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerDeleteBillingRunStagesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BillerDeleteBillingRunStagesService,
    private readonly getService: BillerGetBillingRunStagesService,
  ) {}

  @EmitEvent('biller.billingRunStage.deleted')
  @Format(BillerBillingRunStageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStage[]> {
    const billingRunStages = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return billingRunStages;
  }
}
