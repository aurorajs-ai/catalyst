/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage } from '@api/graphql';
import { BillerFindBillingRunStageByIdService } from '@app/biller/billing-run-stage/application/find/biller-find-billing-run-stage-by-id.service';
import { BillerBillingRunStageFieldSchema } from '@app/biller/billing-run-stage/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindBillingRunStageByIdHandler {
  constructor(private readonly findByIdService: BillerFindBillingRunStageByIdService) {}

  @Format(BillerBillingRunStageFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStage> {
    const billingRunStage = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!billingRunStage) {
      throw new NotFoundException(`BillerBillingRunStage with id: ${id}, not found`);
    }

    return billingRunStage;
  }
}
