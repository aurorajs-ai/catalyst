/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen (design D13): see the controller's header.
 */
import { IamAccount } from '@api/graphql';
import { BillerLaunchBillingRunBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('biller.billingRun.launch')
export class BillerLaunchBillingRunBillingRunResolver {
  constructor(private readonly handler: BillerLaunchBillingRunBillingRunHandler) {}

  @Mutation('billerLaunchBillingRunBillingRun')
  async main(
    @Args('period') period: string,
    @Args('cycle') cycle: string,
    @CurrentAccount() account: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(
      { period, cycle, launchedByAccountId: account.id },
      { timezone, repositoryOptions: { auditing } },
    );
  }
}
