/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { BillerCreateCustomerInput } from '@api/graphql';
import { BillerCreateCustomersHandler } from '@app/biller/customer';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.customer.create')
export class BillerCreateCustomersResolver {
  constructor(private readonly handler: BillerCreateCustomersHandler) {}

  @Mutation('billerCreateCustomers')
  async main(
    @Args('payload') payload: BillerCreateCustomerInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
