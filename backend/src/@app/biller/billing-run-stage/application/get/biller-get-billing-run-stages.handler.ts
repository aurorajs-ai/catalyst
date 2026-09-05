/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage } from '@api/graphql';
import { BillerGetBillingRunStagesService } from '@app/biller/billing-run-stage/application/get/biller-get-billing-run-stages.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerGetBillingRunStagesHandler {
  constructor(private readonly getService: BillerGetBillingRunStagesService) {}

  @Format(BillerBillingRunStageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStage[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
