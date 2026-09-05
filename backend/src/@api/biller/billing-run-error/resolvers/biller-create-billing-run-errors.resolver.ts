/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerCreateBillingRunErrorInput } from '@api/graphql';
import { BillerCreateBillingRunErrorsHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunError.create')
export class BillerCreateBillingRunErrorsResolver {
  constructor(private readonly handler: BillerCreateBillingRunErrorsHandler) {}

  @Mutation('billerCreateBillingRunErrors')
  async main(
    @Args('payload') payload: BillerCreateBillingRunErrorInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
