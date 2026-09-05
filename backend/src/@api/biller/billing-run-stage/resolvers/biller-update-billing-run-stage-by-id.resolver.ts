/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage, BillerUpdateBillingRunStageByIdInput } from '@api/graphql';
import { BillerUpdateBillingRunStageByIdHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunStage.update')
export class BillerUpdateBillingRunStageByIdResolver {
  constructor(private readonly handler: BillerUpdateBillingRunStageByIdHandler) {}

  @Mutation('billerUpdateBillingRunStageById')
  async main(
    @Args('payload') payload: BillerUpdateBillingRunStageByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunStage> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
