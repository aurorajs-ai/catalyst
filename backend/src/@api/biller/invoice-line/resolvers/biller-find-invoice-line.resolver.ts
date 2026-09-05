/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerFindInvoiceLineHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoiceLine.get')
export class BillerFindInvoiceLineResolver {
  constructor(private readonly handler: BillerFindInvoiceLineHandler) {}

  @Query('billerFindInvoiceLine')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerInvoiceLine> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
