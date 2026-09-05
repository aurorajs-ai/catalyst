/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerDeleteInvoiceLinesHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoiceLine.delete')
export class BillerDeleteInvoiceLinesResolver {
  constructor(private readonly handler: BillerDeleteInvoiceLinesHandler) {}

  @Mutation('billerDeleteInvoiceLines')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerInvoiceLine[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
