/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriod } from '@api/graphql';
import { BillerFindBillingPeriodByIdHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingPeriod.get')
export class BillerFindBillingPeriodByIdResolver {
  constructor(private readonly handler: BillerFindBillingPeriodByIdHandler) {}

  @Query('billerFindBillingPeriodById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingPeriod> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
