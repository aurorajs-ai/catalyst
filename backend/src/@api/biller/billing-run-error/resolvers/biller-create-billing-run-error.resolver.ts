/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError, BillerCreateBillingRunErrorInput } from '@api/graphql';
import { BillerCreateBillingRunErrorHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunError.create')
export class BillerCreateBillingRunErrorResolver {
  constructor(private readonly handler: BillerCreateBillingRunErrorHandler) {}

  @Mutation('billerCreateBillingRunError')
  async main(
    @Args('payload') payload: BillerCreateBillingRunErrorInput,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunError> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
