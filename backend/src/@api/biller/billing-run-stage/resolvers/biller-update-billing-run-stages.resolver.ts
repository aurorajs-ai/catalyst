/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage, BillerUpdateBillingRunStagesInput } from '@api/graphql';
import { BillerUpdateBillingRunStagesHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunStage.update')
export class BillerUpdateBillingRunStagesResolver {
  constructor(private readonly handler: BillerUpdateBillingRunStagesHandler) {}

  @Mutation('billerUpdateBillingRunStages')
  async main(
    @Args('payload') payload: BillerUpdateBillingRunStagesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunStage[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
