/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerUpdateBillingRunErrorsInput } from '@api/graphql';
import { BillerDrizzleBillingRunErrorRepository } from '@app/biller/billing-run-error/infrastructure/drizzle/biller-drizzle-billing-run-error.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateBillingRunErrorsService {
  constructor(private readonly repository: BillerDrizzleBillingRunErrorRepository) {}

  async main(
    payload: BillerUpdateBillingRunErrorsInput,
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
