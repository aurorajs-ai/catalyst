/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer } from '@api/graphql';
import { BillerFindCustomerByIdService } from '@app/biller/customer/application/find/biller-find-customer-by-id.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BillerFindCustomerByIdHandler {
  constructor(private readonly findByIdService: BillerFindCustomerByIdService) {}

  @Format(BillerCustomerFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerCustomer> {
    const customer = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!customer) {
      throw new NotFoundException(`BillerCustomer with id: ${id}, not found`);
    }

    return customer;
  }
}
