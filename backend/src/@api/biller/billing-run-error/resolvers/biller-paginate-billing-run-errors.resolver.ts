/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateBillingRunErrorsHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunError.get')
export class BillerPaginateBillingRunErrorsResolver {
  constructor(private readonly handler: BillerPaginateBillingRunErrorsHandler) {}

  @Query('billerPaginateBillingRunErrors')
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
