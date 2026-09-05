/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError, BillerUpdateBillingRunErrorByIdInput } from '@api/graphql';
import { BillerUpdateBillingRunErrorByIdHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunError.update')
export class BillerUpdateBillingRunErrorByIdResolver {
  constructor(private readonly handler: BillerUpdateBillingRunErrorByIdHandler) {}

  @Mutation('billerUpdateBillingRunErrorById')
  async main(
    @Args('payload') payload: BillerUpdateBillingRunErrorByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunError> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
