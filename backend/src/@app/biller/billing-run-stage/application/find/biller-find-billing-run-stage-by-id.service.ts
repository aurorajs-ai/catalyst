/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage } from '@api/graphql';
import { BillerDrizzleBillingRunStageRepository } from '@app/biller/billing-run-stage/infrastructure/drizzle/biller-drizzle-billing-run-stage.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindBillingRunStageByIdService {
  constructor(private readonly repository: BillerDrizzleBillingRunStageRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerBillingRunStage> {
    const billingRunStage = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return billingRunStage;
  }
}
