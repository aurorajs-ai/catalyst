/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle, BillerUpdateBillingCycleByIdInput } from '@api/graphql';
import { BillerUpdateBillingCycleByIdHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingCycle.update')
export class BillerUpdateBillingCycleByIdResolver {
  constructor(private readonly handler: BillerUpdateBillingCycleByIdHandler) {}

  @Mutation('billerUpdateBillingCycleById')
  async main(
    @Args('payload') payload: BillerUpdateBillingCycleByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerBillingCycle> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
