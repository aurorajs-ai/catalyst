/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateBillingPeriodsHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingPeriod.get')
export class BillerPaginateBillingPeriodsResolver {
  constructor(private readonly handler: BillerPaginateBillingPeriodsHandler) {}

  @Query('billerPaginateBillingPeriods')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
