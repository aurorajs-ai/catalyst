/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerDrizzleBillingRunRepository } from '@app/biller/billing-run/infrastructure/drizzle/biller-drizzle-billing-run.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

import { BillerCreateBillingRunPayload } from '../biller-billing-run.payload-types';

@Injectable()
export class BillerCreateBillingRunsService {
  constructor(private readonly repository: BillerDrizzleBillingRunRepository) {}

  async main(payload: BillerCreateBillingRunPayload[], handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
