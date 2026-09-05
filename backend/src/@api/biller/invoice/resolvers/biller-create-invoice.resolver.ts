/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerCreateInvoiceInput, BillerInvoice } from '@api/graphql';
import { BillerCreateInvoiceHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoice.create')
export class BillerCreateInvoiceResolver {
  constructor(private readonly handler: BillerCreateInvoiceHandler) {}

  @Mutation('billerCreateInvoice')
  async main(
    @Args('payload') payload: BillerCreateInvoiceInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerInvoice> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
