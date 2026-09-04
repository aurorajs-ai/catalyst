/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerUpdateCustomersInput } from '@api/graphql';
import { BillerDrizzleCustomerRepository } from '@app/biller/customer/infrastructure/drizzle/biller-drizzle-customer.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerUpdateCustomersService {
  constructor(private readonly repository: BillerDrizzleCustomerRepository) {}

  async main(
    payload: BillerUpdateCustomersInput,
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
