/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage } from '@api/graphql';
import { BillerFindBillingRunStageHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunStage.get')
export class BillerFindBillingRunStageResolver {
  constructor(private readonly handler: BillerFindBillingRunStageHandler) {}

  @Query('billerFindBillingRunStage')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunStage> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
