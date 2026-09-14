/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage, BillerUpdateBillingRunStagesInput } from '@api/graphql';
import { BillerGetBillingRunStagesService } from '@app/biller/billing-run-stage/application/get/biller-get-billing-run-stages.service';
import { BillerUpdateBillingRunStagesService } from '@app/biller/billing-run-stage/application/update/biller-update-billing-run-stages.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateBillingRunStagesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BillerUpdateBillingRunStagesService,
    private readonly getService: BillerGetBillingRunStagesService,
  ) {}

  @EmitEvent('biller.billingRunStage.updated')
  @ApplySchema({ schema: BillerBillingRunStageFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateBillingRunStagesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStage[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
