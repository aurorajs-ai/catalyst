/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerCreateBillingRunStageInput } from '@api/graphql';
import { BillerCreateBillingRunStagesHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunStage.create')
export class BillerCreateBillingRunStagesResolver {
  constructor(private readonly handler: BillerCreateBillingRunStagesHandler) {}

  @Mutation('billerCreateBillingRunStages')
  async main(
    @Args('payload') payload: BillerCreateBillingRunStageInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
