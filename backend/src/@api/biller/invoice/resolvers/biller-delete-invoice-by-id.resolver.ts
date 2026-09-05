/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice } from '@api/graphql';
import { BillerDeleteInvoiceByIdHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoice.delete')
export class BillerDeleteInvoiceByIdResolver {
  constructor(private readonly handler: BillerDeleteInvoiceByIdHandler) {}

  @Mutation('billerDeleteInvoiceById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerInvoice> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
