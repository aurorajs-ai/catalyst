/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerDrizzleBillingRunStageRepository } from '@app/biller/billing-run-stage/infrastructure/drizzle/biller-drizzle-billing-run-stage.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BillerCreateBillingRunStagePayload } from '../biller-billing-run-stage.payload-types';

@Injectable()
export class BillerCreateBillingRunStagesService {
  constructor(private readonly repository: BillerDrizzleBillingRunStageRepository) {}

  async main(
    payload: BillerCreateBillingRunStagePayload[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
