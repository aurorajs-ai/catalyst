/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import { BillerBillingRunStage } from '@api/graphql';
import { BillerDeleteBillingRunStageByIdHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunStage.delete')
export class BillerDeleteBillingRunStageByIdResolver {
  constructor(private readonly handler: BillerDeleteBillingRunStageByIdHandler) {}

  @Mutation('billerDeleteBillingRunStageById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunStage> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
