/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen (design D13): see the controller's header.
 */
import { BillerRetryBillingRunCustomerBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.retryCustomer')
export class BillerRetryBillingRunCustomerBillingRunResolver {
  constructor(private readonly handler: BillerRetryBillingRunCustomerBillingRunHandler) {}

  @Mutation('billerRetryBillingRunCustomerBillingRun')
  async main(
    @Args('runId') runId: string,
    @Args('customerId') customerId: string,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(
      { runId, customerId },
      { timezone, repositoryOptions: { auditing } },
    );
  }
}
