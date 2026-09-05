/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerInvoice, BillerUpdateInvoicesInput } from '@api/graphql';
import { BillerUpdateInvoicesHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.invoice.update')
export class BillerUpdateInvoicesResolver {
  constructor(private readonly handler: BillerUpdateInvoicesHandler) {}

  @Mutation('billerUpdateInvoices')
  async main(
    @Args('payload') payload: BillerUpdateInvoicesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerInvoice[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
