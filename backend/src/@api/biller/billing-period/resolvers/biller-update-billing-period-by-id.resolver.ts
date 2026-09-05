/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod, BillerUpdateBillingPeriodByIdInput } from '@api/graphql';
import { BillerUpdateBillingPeriodByIdHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingPeriod.update')
export class BillerUpdateBillingPeriodByIdResolver {
  constructor(private readonly handler: BillerUpdateBillingPeriodByIdHandler) {}

  @Mutation('billerUpdateBillingPeriodById')
  async main(
    @Args('payload') payload: BillerUpdateBillingPeriodByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerBillingPeriod> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
