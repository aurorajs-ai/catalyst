/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun, BillerUpdateBillingRunsInput } from '@api/graphql';
import { BillerUpdateBillingRunsHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.update')
export class BillerUpdateBillingRunsResolver {
  constructor(private readonly handler: BillerUpdateBillingRunsHandler) {}

  @Mutation('billerUpdateBillingRuns')
  async main(
    @Args('payload') payload: BillerUpdateBillingRunsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerBillingRun[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
