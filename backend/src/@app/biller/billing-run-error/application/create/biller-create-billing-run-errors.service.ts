/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerCreateBillingRunErrorInput } from '@api/graphql';
import { BillerDrizzleBillingRunErrorRepository } from '@app/biller/billing-run-error/infrastructure/drizzle/biller-drizzle-billing-run-error.repository';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerCreateBillingRunErrorsService {
  constructor(private readonly repository: BillerDrizzleBillingRunErrorRepository) {}

  async main(
    payload: BillerCreateBillingRunErrorInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.insert(payload, {
      insertOptions: handlerMeta?.repositoryOptions,
    });
  }
}
