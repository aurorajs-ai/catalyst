/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage } from '@api/graphql';
import { BillerDeleteBillingRunStagesHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunStage.delete')
export class BillerDeleteBillingRunStagesResolver {
  constructor(private readonly handler: BillerDeleteBillingRunStagesHandler) {}

  @Mutation('billerDeleteBillingRunStages')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunStage[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
