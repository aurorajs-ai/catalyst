/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage, BillerCreateBillingRunStageInput } from '@api/graphql';
import { BillerCreateBillingRunStageHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunStage.create')
export class BillerCreateBillingRunStageResolver {
  constructor(private readonly handler: BillerCreateBillingRunStageHandler) {}

  @Mutation('billerCreateBillingRunStage')
  async main(
    @Args('payload') payload: BillerCreateBillingRunStageInput,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunStage> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
