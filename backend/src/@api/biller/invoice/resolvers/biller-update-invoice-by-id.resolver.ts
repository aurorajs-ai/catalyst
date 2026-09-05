/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice, BillerUpdateInvoiceByIdInput } from '@api/graphql';
import { BillerUpdateInvoiceByIdHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoice.update')
export class BillerUpdateInvoiceByIdResolver {
  constructor(private readonly handler: BillerUpdateInvoiceByIdHandler) {}

  @Mutation('billerUpdateInvoiceById')
  async main(
    @Args('payload') payload: BillerUpdateInvoiceByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerInvoice> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
