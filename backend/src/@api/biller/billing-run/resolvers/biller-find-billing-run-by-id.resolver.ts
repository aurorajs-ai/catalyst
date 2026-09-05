/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun } from '@api/graphql';
import { BillerFindBillingRunByIdHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.get')
export class BillerFindBillingRunByIdResolver {
  constructor(private readonly handler: BillerFindBillingRunByIdHandler) {}

  @Query('billerFindBillingRunById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRun> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
