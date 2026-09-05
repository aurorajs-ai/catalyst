/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerCreateInvoiceInput } from '@api/graphql';
import { BillerCreateInvoicesHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoice.create')
export class BillerCreateInvoicesResolver {
  constructor(private readonly handler: BillerCreateInvoicesHandler) {}

  @Mutation('billerCreateInvoices')
  async main(
    @Args('payload') payload: BillerCreateInvoiceInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
