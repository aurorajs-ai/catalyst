/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun, BillerUpdateBillingRunByIdInput } from '@api/graphql';
import { BillerUpdateBillingRunByIdHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.update')
export class BillerUpdateBillingRunByIdResolver {
  constructor(private readonly handler: BillerUpdateBillingRunByIdHandler) {}

  @Mutation('billerUpdateBillingRunById')
  async main(
    @Args('payload') payload: BillerUpdateBillingRunByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerBillingRun> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
