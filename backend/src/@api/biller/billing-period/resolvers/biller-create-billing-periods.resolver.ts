/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerCreateBillingPeriodInput } from '@api/graphql';
import { BillerCreateBillingPeriodsHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingPeriod.create')
export class BillerCreateBillingPeriodsResolver {
  constructor(private readonly handler: BillerCreateBillingPeriodsHandler) {}

  @Mutation('billerCreateBillingPeriods')
  async main(
    @Args('payload') payload: BillerCreateBillingPeriodInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
