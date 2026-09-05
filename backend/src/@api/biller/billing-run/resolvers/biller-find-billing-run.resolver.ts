/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun } from '@api/graphql';
import { BillerFindBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.get')
export class BillerFindBillingRunResolver {
  constructor(private readonly handler: BillerFindBillingRunHandler) {}

  @Query('billerFindBillingRun')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRun> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
