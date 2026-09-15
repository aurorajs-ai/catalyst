/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerDrizzleBillingRunRepository } from '@app/biller/billing-run/infrastructure/drizzle/biller-drizzle-billing-run.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

import { BillerUpdateBillingRunByIdPayload } from '../biller-billing-run.payload-types';

@Injectable()
export class BillerUpdateBillingRunByIdService {
  constructor(private readonly repository: BillerDrizzleBillingRunRepository) {}

  async main(
    payload: BillerUpdateBillingRunByIdPayload,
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
