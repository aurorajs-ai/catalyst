/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer } from '@api/graphql';
import { BillerDrizzleCustomerRepository } from '@app/biller/customer/infrastructure/drizzle/biller-drizzle-customer.repository';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerFindCustomerService {
  constructor(private readonly repository: BillerDrizzleCustomerRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCustomer> {
    const customer = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return customer;
  }
}
