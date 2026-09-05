/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerDrizzleBillingRunStageRepository } from '@app/biller/billing-run-stage/infrastructure/drizzle/biller-drizzle-billing-run-stage.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BillerUpdateBillingRunStagesPayload } from '../biller-billing-run-stage.payload-types';

@Injectable()
export class BillerUpdateAndIncrementBillingRunStagesService {
  constructor(private readonly repository: BillerDrizzleBillingRunStageRepository) {}

  async main(
    payload: BillerUpdateBillingRunStagesPayload,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateAndIncrement(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateAndIncrementOptions: handlerMeta?.repositoryOptions,
    });
  }
}
