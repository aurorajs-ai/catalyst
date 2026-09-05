/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod, BillerUpdateBillingPeriodsInput } from '@api/graphql';
import { BillerUpdateBillingPeriodsHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingPeriod.update')
export class BillerUpdateBillingPeriodsResolver {
  constructor(private readonly handler: BillerUpdateBillingPeriodsHandler) {}

  @Mutation('billerUpdateBillingPeriods')
  async main(
    @Args('payload') payload: BillerUpdateBillingPeriodsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerBillingPeriod[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
