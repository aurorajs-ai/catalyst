/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCreateCustomerInput, BillerCustomer } from '@api/graphql';
import { BillerCreateCustomerHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.customer.create')
export class BillerCreateCustomerResolver {
  constructor(private readonly handler: BillerCreateCustomerHandler) {}

  @Mutation('billerCreateCustomer')
  async main(
    @Args('payload') payload: BillerCreateCustomerInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerCustomer> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
