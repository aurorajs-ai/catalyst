/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateBillingRunStagesHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunStage.get')
export class BillerPaginateBillingRunStagesResolver {
  constructor(private readonly handler: BillerPaginateBillingRunStagesHandler) {}

  @Query('billerPaginateBillingRunStages')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
