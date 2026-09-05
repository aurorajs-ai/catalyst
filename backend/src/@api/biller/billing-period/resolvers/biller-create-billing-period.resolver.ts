/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod, BillerCreateBillingPeriodInput } from '@api/graphql';
import { BillerCreateBillingPeriodHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingPeriod.create')
export class BillerCreateBillingPeriodResolver {
  constructor(private readonly handler: BillerCreateBillingPeriodHandler) {}

  @Mutation('billerCreateBillingPeriod')
  async main(
    @Args('payload') payload: BillerCreateBillingPeriodInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerBillingPeriod> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
