/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRun, BillerCreateBillingRunInput } from '@api/graphql';
import { BillerCreateBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.create')
export class BillerCreateBillingRunResolver {
  constructor(private readonly handler: BillerCreateBillingRunHandler) {}

  @Mutation('billerCreateBillingRun')
  async main(
    @Args('payload') payload: BillerCreateBillingRunInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BillerBillingRun> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
