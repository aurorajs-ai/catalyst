/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen (design D13): see the controller's header.
 */
import { BillerCancelBillingRunBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.cancel')
export class BillerCancelBillingRunBillingRunResolver {
  constructor(private readonly handler: BillerCancelBillingRunBillingRunHandler) {}

  @Mutation('billerCancelBillingRunBillingRun')
  async main(
    @Args('runId') runId: string,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main({ runId }, { timezone, repositoryOptions: { auditing } });
  }
}
