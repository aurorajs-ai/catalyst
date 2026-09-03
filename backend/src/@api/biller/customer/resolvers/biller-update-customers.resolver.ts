/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer, BillerUpdateCustomersInput } from '@api/graphql';
import { BillerUpdateCustomersHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.customer.update')
export class BillerUpdateCustomersResolver {
  constructor(private readonly handler: BillerUpdateCustomersHandler) {}

  @Mutation('billerUpdateCustomers')
  async main(
    @Args('payload') payload: BillerUpdateCustomersInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerCustomer[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
