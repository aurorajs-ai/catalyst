/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerUpdateBillingRunByIdInput } from '@api/graphql';
import { BillerRetryBillingRunCustomerBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.update')
export class BillerRetryBillingRunCustomerBillingRunResolver {
  constructor(private readonly handler: BillerRetryBillingRunCustomerBillingRunHandler) {}

  @Mutation('billerRetryBillingRunCustomerBillingRun')
  async main(
    @Args('payload') payload: BillerUpdateBillingRunByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
