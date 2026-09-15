/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle, BillerCreateBillingCycleInput } from '@api/graphql';
import { BillerCreateBillingCycleHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingCycle.create')
export class BillerCreateBillingCycleResolver {
  constructor(private readonly handler: BillerCreateBillingCycleHandler) {}

  @Mutation('billerCreateBillingCycle')
  async main(
    @Args('payload') payload: BillerCreateBillingCycleInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerBillingCycle> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
