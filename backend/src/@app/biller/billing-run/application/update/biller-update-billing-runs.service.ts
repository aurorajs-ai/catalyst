/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerDrizzleBillingRunRepository } from '@app/biller/billing-run/infrastructure/drizzle/biller-drizzle-billing-run.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

import { BillerUpdateBillingRunsPayload } from '../biller-billing-run.payload-types';

@Injectable()
export class BillerUpdateBillingRunsService {
  constructor(private readonly repository: BillerDrizzleBillingRunRepository) {}

  async main(
    payload: BillerUpdateBillingRunsPayload,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.update(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateOptions: handlerMeta?.repositoryOptions,
    });
  }
}
