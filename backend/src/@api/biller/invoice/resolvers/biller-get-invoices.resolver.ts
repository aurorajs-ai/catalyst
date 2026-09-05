/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice } from '@api/graphql';
import { BillerGetInvoicesHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoice.get')
export class BillerGetInvoicesResolver {
  constructor(private readonly handler: BillerGetInvoicesHandler) {}

  @Query('billerGetInvoices')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerInvoice[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
