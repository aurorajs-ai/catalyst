/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateCustomersHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.customer.get')
export class BillerPaginateCustomersResolver {
  constructor(private readonly handler: BillerPaginateCustomersHandler) {}

  @Query('billerPaginateCustomers')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
