/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle, BillerUpdateBillingCyclesInput } from '@api/graphql';
import { BillerUpdateBillingCyclesHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingCycle.update')
export class BillerUpdateBillingCyclesResolver {
  constructor(private readonly handler: BillerUpdateBillingCyclesHandler) {}

  @Mutation('billerUpdateBillingCycles')
  async main(
    @Args('payload') payload: BillerUpdateBillingCyclesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerBillingCycle[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
