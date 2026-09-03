/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer } from '@api/graphql';
import { BillerFindCustomerHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.customer.get')
export class BillerFindCustomerResolver {
  constructor(private readonly handler: BillerFindCustomerHandler) {}

  @Query('billerFindCustomer')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerCustomer> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
