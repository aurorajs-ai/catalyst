/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCustomer, BillerUpdateCustomerByIdInput } from '@api/graphql';
import { BillerUpdateCustomerByIdHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.customer.update')
export class BillerUpdateCustomerByIdResolver {
  constructor(private readonly handler: BillerUpdateCustomerByIdHandler) {}

  @Mutation('billerUpdateCustomerById')
  async main(
    @Args('payload') payload: BillerUpdateCustomerByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerCustomer> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
