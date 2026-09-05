/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun } from '@api/graphql';
import { BillerGetBillingRunsHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.get')
export class BillerGetBillingRunsResolver {
  constructor(private readonly handler: BillerGetBillingRunsHandler) {}

  @Query('billerGetBillingRuns')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRun[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
