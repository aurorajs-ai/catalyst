/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerInvoiceLine } from '@api/graphql';
import { BillerFindInvoiceLineByIdHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoiceLine.get')
export class BillerFindInvoiceLineByIdResolver {
  constructor(private readonly handler: BillerFindInvoiceLineByIdHandler) {}

  @Query('billerFindInvoiceLineById')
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
