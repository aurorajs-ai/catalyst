/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod } from '@api/graphql';
import { BillerGetBillingPeriodsHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingPeriod.get')
export class BillerGetBillingPeriodsResolver {
  constructor(private readonly handler: BillerGetBillingPeriodsHandler) {}

  @Query('billerGetBillingPeriods')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingPeriod[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
