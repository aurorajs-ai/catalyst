/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import { BillerBillingRunError } from '@api/graphql';
import { BillerFindBillingRunErrorByIdHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRunError.get')
export class BillerFindBillingRunErrorByIdResolver {
  constructor(private readonly handler: BillerFindBillingRunErrorByIdHandler) {}

  @Query('billerFindBillingRunErrorById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerBillingRunError> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
