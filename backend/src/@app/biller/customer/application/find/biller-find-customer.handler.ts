/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer } from '@api/graphql';
import { BillerFindCustomerService } from '@app/biller/customer/application/find/biller-find-customer.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindCustomerHandler {
  constructor(private readonly findService: BillerFindCustomerService) {}

  @Format(BillerCustomerFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCustomer> {
    const customer = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!customer) {
      throw new NotFoundException(`BillerCustomer not found`);
    }

    return customer;
  }
}
