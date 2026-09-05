/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { BillerPaginateInvoicesHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoice.get')
export class BillerPaginateInvoicesResolver {
  constructor(private readonly handler: BillerPaginateInvoicesHandler) {}

  @Query('billerPaginateInvoices')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
