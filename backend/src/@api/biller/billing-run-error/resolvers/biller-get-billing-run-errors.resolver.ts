/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError } from '@api/graphql';
import { BillerGetBillingRunErrorsHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunError.get')
export class BillerGetBillingRunErrorsResolver {
  constructor(private readonly handler: BillerGetBillingRunErrorsHandler) {}

  @Query('billerGetBillingRunErrors')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunError[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
