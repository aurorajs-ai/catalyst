/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine, BillerUpdateInvoiceLinesInput } from '@api/graphql';
import { BillerUpdateInvoiceLinesHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoiceLine.update')
export class BillerUpdateInvoiceLinesResolver {
  constructor(private readonly handler: BillerUpdateInvoiceLinesHandler) {}

  @Mutation('billerUpdateInvoiceLines')
  async main(
    @Args('payload') payload: BillerUpdateInvoiceLinesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerInvoiceLine[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
