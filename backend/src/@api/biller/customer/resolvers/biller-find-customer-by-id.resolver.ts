/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer } from '@api/graphql';
import { BillerFindCustomerByIdHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.customer.get')
export class BillerFindCustomerByIdResolver {
  constructor(private readonly handler: BillerFindCustomerByIdHandler) {}

  @Query('billerFindCustomerById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerCustomer> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
