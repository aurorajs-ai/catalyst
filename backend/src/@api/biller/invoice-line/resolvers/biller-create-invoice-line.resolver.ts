/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerCreateInvoiceLineInput, BillerInvoiceLine } from '@api/graphql';
import { BillerCreateInvoiceLineHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoiceLine.create')
export class BillerCreateInvoiceLineResolver {
  constructor(private readonly handler: BillerCreateInvoiceLineHandler) {}

  @Mutation('billerCreateInvoiceLine')
  async main(
    @Args('payload') payload: BillerCreateInvoiceLineInput,
    @Timezone() timezone?: string,
  ): Promise<BillerInvoiceLine> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
