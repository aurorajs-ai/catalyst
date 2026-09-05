/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerCreateBillingRunInput } from '@api/graphql';
import { BillerCreateBillingRunsHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.create')
export class BillerCreateBillingRunsResolver {
  constructor(private readonly handler: BillerCreateBillingRunsHandler) {}

  @Mutation('billerCreateBillingRuns')
  async main(
    @Args('payload') payload: BillerCreateBillingRunInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
