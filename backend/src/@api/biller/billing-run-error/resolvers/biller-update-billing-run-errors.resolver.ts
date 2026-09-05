/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError, BillerUpdateBillingRunErrorsInput } from '@api/graphql';
import { BillerUpdateBillingRunErrorsHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunError.update')
export class BillerUpdateBillingRunErrorsResolver {
  constructor(private readonly handler: BillerUpdateBillingRunErrorsHandler) {}

  @Mutation('billerUpdateBillingRunErrors')
  async main(
    @Args('payload') payload: BillerUpdateBillingRunErrorsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunError[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
