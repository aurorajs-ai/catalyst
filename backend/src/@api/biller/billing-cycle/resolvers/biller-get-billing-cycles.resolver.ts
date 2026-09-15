/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerGetBillingCyclesHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingCycle.get')
export class BillerGetBillingCyclesResolver {
  constructor(private readonly handler: BillerGetBillingCyclesHandler) {}

  @Query('billerGetBillingCycles')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingCycle[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
