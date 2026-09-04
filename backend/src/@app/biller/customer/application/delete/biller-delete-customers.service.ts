/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerDrizzleCustomerRepository } from '@app/biller/customer/infrastructure/drizzle/biller-drizzle-customer.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerDeleteCustomersService {
  constructor(private readonly repository: BillerDrizzleCustomerRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const customers = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (customers.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
