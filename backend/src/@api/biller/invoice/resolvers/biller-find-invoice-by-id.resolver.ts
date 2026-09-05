/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice } from '@api/graphql';
import { BillerFindInvoiceByIdHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoice.get')
export class BillerFindInvoiceByIdResolver {
  constructor(private readonly handler: BillerFindInvoiceByIdHandler) {}

  @Query('billerFindInvoiceById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BillerInvoice> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
