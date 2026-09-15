/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycle } from '@api/graphql';
import { BillerFindBillingCycleByIdHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingCycle.get')
export class BillerFindBillingCycleByIdResolver {
  constructor(private readonly handler: BillerFindBillingCycleByIdHandler) {}

  @Query('billerFindBillingCycleById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingCycle> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
