/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerUpdateBillingRunErrorByIdInput } from '@api/graphql';
import { BillerDrizzleBillingRunErrorRepository } from '@app/biller/billing-run-error/infrastructure/drizzle/biller-drizzle-billing-run-error.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateBillingRunErrorByIdService {
  constructor(private readonly repository: BillerDrizzleBillingRunErrorRepository) {}

  async main(
    payload: BillerUpdateBillingRunErrorByIdInput,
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
