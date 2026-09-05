/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage } from '@api/graphql';
import { BillerFindBillingRunStageService } from '@app/biller/billing-run-stage/application/find/biller-find-billing-run-stage.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingRunStageHandler {
  constructor(private readonly findService: BillerFindBillingRunStageService) {}

  @Format(BillerBillingRunStageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStage> {
    const billingRunStage = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!billingRunStage) {
      throw new NotFoundException(`BillerBillingRunStage not found`);
    }

    return billingRunStage;
  }
}
