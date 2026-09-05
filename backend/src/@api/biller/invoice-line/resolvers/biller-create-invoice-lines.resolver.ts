/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerCreateInvoiceLineInput } from '@api/graphql';
import { BillerCreateInvoiceLinesHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoiceLine.create')
export class BillerCreateInvoiceLinesResolver {
  constructor(private readonly handler: BillerCreateInvoiceLinesHandler) {}

  @Mutation('billerCreateInvoiceLines')
  async main(
    @Args('payload') payload: BillerCreateInvoiceLineInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
