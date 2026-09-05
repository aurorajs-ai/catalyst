/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerDrizzleBillingRunErrorRepository } from '@app/biller/billing-run-error/infrastructure/drizzle/biller-drizzle-billing-run-error.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteBillingRunErrorsService {
  constructor(private readonly repository: BillerDrizzleBillingRunErrorRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const billingRunErrors = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (billingRunErrors.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
