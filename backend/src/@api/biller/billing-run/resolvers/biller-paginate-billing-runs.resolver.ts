/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateBillingRunsHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.get')
export class BillerPaginateBillingRunsResolver {
  constructor(private readonly handler: BillerPaginateBillingRunsHandler) {}

  @Query('billerPaginateBillingRuns')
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
