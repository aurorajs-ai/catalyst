/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerCreateBillingCycleInput } from '@api/graphql';
import { BillerCreateBillingCyclesHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingCycle.create')
export class BillerCreateBillingCyclesResolver {
  constructor(private readonly handler: BillerCreateBillingCyclesHandler) {}

  @Mutation('billerCreateBillingCycles')
  async main(
    @Args('payload') payload: BillerCreateBillingCycleInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
