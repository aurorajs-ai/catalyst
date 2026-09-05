/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerDrizzleBillingRunStageRepository } from '@app/biller/billing-run-stage/infrastructure/drizzle/biller-drizzle-billing-run-stage.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BillerUpdateBillingRunStageByIdPayload } from '../biller-billing-run-stage.payload-types';

@Injectable()
export class BillerUpdateBillingRunStageByIdService {
  constructor(private readonly repository: BillerDrizzleBillingRunStageRepository) {}

  async main(
    payload: BillerUpdateBillingRunStageByIdPayload,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
