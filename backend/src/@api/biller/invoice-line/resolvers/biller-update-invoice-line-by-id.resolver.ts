/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine, BillerUpdateInvoiceLineByIdInput } from '@api/graphql';
import { BillerUpdateInvoiceLineByIdHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoiceLine.update')
export class BillerUpdateInvoiceLineByIdResolver {
  constructor(private readonly handler: BillerUpdateInvoiceLineByIdHandler) {}

  @Mutation('billerUpdateInvoiceLineById')
  async main(
    @Args('payload') payload: BillerUpdateInvoiceLineByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerInvoiceLine> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
