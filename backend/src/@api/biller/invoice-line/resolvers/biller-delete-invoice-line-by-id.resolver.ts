/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerDeleteInvoiceLineByIdHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoiceLine.delete')
export class BillerDeleteInvoiceLineByIdResolver {
  constructor(private readonly handler: BillerDeleteInvoiceLineByIdHandler) {}

  @Mutation('billerDeleteInvoiceLineById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerInvoiceLine> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
