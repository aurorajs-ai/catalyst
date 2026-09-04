/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateCustomersService } from '@app/biller/customer/application/paginate/biller-paginate-customers.service';
import { BillerCustomerFieldSchema } from '@app/biller/customer/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BillerPaginateCustomersHandler {
  constructor(private readonly paginateService: BillerPaginateCustomersService) {}

  @Format(BillerCustomerFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
