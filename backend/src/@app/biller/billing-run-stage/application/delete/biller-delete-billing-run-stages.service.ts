/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerDrizzleBillingRunStageRepository } from '@app/biller/billing-run-stage/infrastructure/drizzle/biller-drizzle-billing-run-stage.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteBillingRunStagesService {
  constructor(private readonly repository: BillerDrizzleBillingRunStageRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const billingRunStages = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (billingRunStages.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
